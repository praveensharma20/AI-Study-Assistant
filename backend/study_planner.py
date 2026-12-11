import json
import os
import uuid
from datetime import date, datetime

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from groq import Groq


def register_study_planner(app, db, roles_required):
    """Register student-only AI Study Planner routes and models."""

    planner = Blueprint("study_planner", __name__, url_prefix="/api/planner")

    class StudySubject(db.Model):
        __tablename__ = "study_planner_subjects"

        id = db.Column(db.Integer, primary_key=True)
        student_id = db.Column(
            db.Integer, db.ForeignKey("users.id"), nullable=False, index=True
        )
        name = db.Column(db.String(100), nullable=False)
        exam_date = db.Column(db.Date, nullable=False)
        created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

        def to_dict(self):
            return {
                "id": self.id,
                "name": self.name,
                "exam_date": self.exam_date.isoformat(),
                "days_remaining": (self.exam_date - date.today()).days,
            }

    class StudyPlan(db.Model):
        __tablename__ = "study_planner_plans"

        id = db.Column(db.Integer, primary_key=True)
        student_id = db.Column(
            db.Integer, db.ForeignKey("users.id"), nullable=False, index=True
        )
        plan_date = db.Column(db.Date, nullable=False, index=True)
        available_hours = db.Column(db.Float, nullable=False)
        tasks = db.Column(db.JSON, nullable=False)
        created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

        def to_dict(self):
            task_list = self.tasks or []
            return {
                "id": self.id,
                "plan_date": self.plan_date.isoformat(),
                "available_hours": self.available_hours,
                "tasks": task_list,
                "completed_tasks": sum(
                    1 for task in task_list if task.get("completed")
                ),
                "total_tasks": len(task_list),
                "created_at": (
                    self.created_at.isoformat() if self.created_at else None
                ),
            }

    def student_id():
        return int(get_jwt_identity())

    def fail(message, status=400):
        return jsonify({"status": "error", "message": message}), status

    @planner.route("/subjects", methods=["GET"])
    @jwt_required()
    @roles_required("student")
    def list_subjects():
        items = (
            StudySubject.query
            .filter_by(student_id=student_id())
            .order_by(StudySubject.exam_date.asc(), StudySubject.name.asc())
            .all()
        )
        return jsonify({
            "status": "success",
            "subjects": [item.to_dict() for item in items],
        }), 200

    @planner.route("/subjects", methods=["POST"])
    @jwt_required()
    @roles_required("student")
    def create_subject():
        data = request.get_json(silent=True) or {}
        name = data.get("name", "")
        exam_date_text = data.get("exam_date", "")

        if not isinstance(name, str) or not name.strip():
            return fail("Subject name is required.")
        name = name.strip()
        if len(name) > 100:
            return fail("Subject name must be 100 characters or fewer.")
        if not isinstance(exam_date_text, str) or not exam_date_text.strip():
            return fail("Exam date is required.")

        try:
            exam_date = date.fromisoformat(exam_date_text.strip())
        except ValueError:
            return fail("Enter the exam date in YYYY-MM-DD format.")

        if exam_date < date.today():
            return fail("Exam date cannot be in the past.")

        duplicate = StudySubject.query.filter(
            StudySubject.student_id == student_id(),
            db.func.lower(StudySubject.name) == name.lower(),
        ).first()
        if duplicate:
            return fail("This subject has already been added.")

        item = StudySubject(
            student_id=student_id(),
            name=name,
            exam_date=exam_date,
        )
        try:
            db.session.add(item)
            db.session.commit()
            return jsonify({
                "status": "success",
                "message": "Subject added successfully.",
                "subject": item.to_dict(),
            }), 201
        except Exception:
            db.session.rollback()
            app.logger.exception("Could not save planner subject.")
            return fail("Could not save the subject.", 500)

    @planner.route("/subjects/<int:subject_id>", methods=["DELETE"])
    @jwt_required()
    @roles_required("student")
    def remove_subject(subject_id):
        item = StudySubject.query.filter_by(
            id=subject_id, student_id=student_id()
        ).first()
        if not item:
            return fail("Subject not found.", 404)

        try:
            db.session.delete(item)
            db.session.commit()
            return jsonify({
                "status": "success",
                "message": "Subject deleted successfully.",
            }), 200
        except Exception:
            db.session.rollback()
            app.logger.exception("Could not delete planner subject.")
            return fail("Could not delete the subject.", 500)

    @planner.route("/generate", methods=["POST"])
    @jwt_required()
    @roles_required("student")
    def generate_plan():
        data = request.get_json(silent=True) or {}

        try:
            hours = float(data.get("available_hours", 0))
        except (TypeError, ValueError):
            return fail("Available study hours must be a number.")

        if not 0.5 <= hours <= 16:
            return fail("Available study hours must be between 0.5 and 16.")

        plan_date_text = data.get("plan_date") or date.today().isoformat()
        if not isinstance(plan_date_text, str):
            return fail("Plan date must use YYYY-MM-DD format.")
        try:
            plan_date = date.fromisoformat(plan_date_text)
        except ValueError:
            return fail("Plan date must use YYYY-MM-DD format.")
        if plan_date < date.today():
            return fail("You cannot generate a plan for a past date.")

        subjects = (
            StudySubject.query
            .filter_by(student_id=student_id())
            .order_by(StudySubject.exam_date.asc())
            .all()
        )
        if not subjects:
            return fail("Add at least one subject before generating a plan.")

        subject_info = [
            {
                "name": item.name,
                "exam_date": item.exam_date.isoformat(),
                "days_remaining": (item.exam_date - plan_date).days,
            }
            for item in subjects
        ]

        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            return fail("AI service is not configured on the server.", 500)

        max_minutes = int(hours * 60)
        prompt = f"""
Create a realistic one-day study timetable.

Plan date: {plan_date.isoformat()}
Available study time: {hours} hours ({max_minutes} minutes) maximum.
Subjects and exam dates:
{json.dumps(subject_info, ensure_ascii=False)}

Rules:
- Prioritize subjects with nearer exams.
- Include focused study sessions and reasonable short breaks.
- Total duration_minutes across ALL tasks, including breaks, must not exceed
  {max_minutes} minutes.
- Make each task actionable. Do not invent a detailed syllabus; use general
  revision, practice, problem-solving, and recap activities.
- Use exact subject names from the list. Use "General" only for a break.
- Start at 9:00 AM and schedule tasks sequentially.
- Return 2 to 8 tasks.
- Return valid JSON only, in this format:
{{
  "tasks": [
    {{
      "title": "Task title",
      "subject": "Subject name",
      "description": "What to do",
      "duration_minutes": 45,
      "start_time": "9:00 AM",
      "end_time": "9:45 AM"
    }}
  ]
}}
"""

        try:
            client = Groq(api_key=api_key)
            result = client.chat.completions.create(
                model="openai/gpt-oss-20b",
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You create practical study schedules. Return valid JSON only."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                max_completion_tokens=2500,
                temperature=0.3,
            )

            raw = (result.choices[0].message.content or "").strip()
            if raw.startswith("```"):
                raw = raw.removeprefix("```json").removeprefix("```")
                raw = raw.removesuffix("```").strip()
            generated = json.loads(raw)
            raw_tasks = generated.get("tasks") if isinstance(generated, dict) else None
            if not isinstance(raw_tasks, list):
                return fail("The AI returned an invalid timetable. Please try again.", 502)

            valid_names = {item.name for item in subjects}
            tasks = []
            total_minutes = 0

            for entry in raw_tasks[:8]:
                if not isinstance(entry, dict):
                    continue
                title = entry.get("title")
                subject = entry.get("subject", "General")
                description = entry.get("description")
                duration = entry.get("duration_minutes")

                if not all(isinstance(value, str) and value.strip()
                           for value in (title, subject, description)):
                    continue
                if not isinstance(duration, int) or isinstance(duration, bool) or duration <= 0:
                    continue
                if subject not in valid_names and subject.lower() != "general":
                    subject = "General"

                total_minutes += duration
                tasks.append({
                    "id": str(uuid.uuid4()),
                    "title": title.strip()[:160],
                    "subject": subject[:100],
                    "description": description.strip()[:1000],
                    "duration_minutes": duration,
                    "start_time": str(entry.get("start_time", ""))[:30],
                    "end_time": str(entry.get("end_time", ""))[:30],
                    "completed": False,
                })

            if not tasks:
                return fail("The AI did not return usable tasks. Please try again.", 502)
            if total_minutes > max_minutes:
                return fail(
                    "The generated timetable exceeded your available study time. Please try again.",
                    502,
                )

            plan = StudyPlan(
                student_id=student_id(),
                plan_date=plan_date,
                available_hours=hours,
                tasks=tasks,
            )
            db.session.add(plan)
            db.session.commit()

            return jsonify({
                "status": "success",
                "message": "Study plan generated successfully.",
                "plan": plan.to_dict(),
            }), 201

        except json.JSONDecodeError:
            return fail("The AI returned an unreadable timetable. Please try again.", 502)
        except Exception:
            db.session.rollback()
            app.logger.exception("Study plan generation failed.")
            return fail("Unable to generate a study plan right now. Please try again.", 502)

    @planner.route("/plans", methods=["GET"])
    @jwt_required()
    @roles_required("student")
    def list_plans():
        items = (
            StudyPlan.query
            .filter_by(student_id=student_id())
            .order_by(StudyPlan.plan_date.desc(), StudyPlan.created_at.desc())
            .limit(30)
            .all()
        )
        return jsonify({
            "status": "success",
            "plans": [item.to_dict() for item in items],
        }), 200

    @planner.route("/tasks/<string:task_id>", methods=["PATCH"])
    @jwt_required()
    @roles_required("student")
    def set_task_completion(task_id):
        data = request.get_json(silent=True) or {}
        completed = data.get("completed")
        if not isinstance(completed, bool):
            return fail("The completed field must be true or false.")

        plans = StudyPlan.query.filter_by(student_id=student_id()).all()
        for plan in plans:
            task_list = [dict(task) for task in (plan.tasks or [])]
            for task in task_list:
                if task.get("id") == task_id:
                    task["completed"] = completed
                    plan.tasks = task_list
                    try:
                        db.session.commit()
                        return jsonify({
                            "status": "success",
                            "message": "Task updated successfully.",
                            "plan": plan.to_dict(),
                        }), 200
                    except Exception:
                        db.session.rollback()
                        app.logger.exception("Could not update planner task.")
                        return fail("Could not update the task.", 500)

        return fail("Study task not found.", 404)

    app.register_blueprint(planner)
    return StudySubject, StudyPlan
