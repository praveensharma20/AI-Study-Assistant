import os
import uuid
from datetime import datetime, timedelta
from functools import wraps

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    jwt_required,
    get_jwt_identity
)
from dotenv import load_dotenv
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename

load_dotenv()

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173"])

# -------------------- CONFIGURATION --------------------

app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=1)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

db = SQLAlchemy(app)
jwt = JWTManager(app)


# -------------------- DATABASE MODELS --------------------

class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)

    role = db.Column(
        db.String(20),
        nullable=False,
        default="student"
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )


class StudyMaterial(db.Model):
    __tablename__ = "study_materials"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False,
        index=True
    )
    original_filename = db.Column(db.String(255), nullable=False)
    stored_filename = db.Column(
        db.String(255),
        unique=True,
        nullable=False
    )
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow)


class Note(db.Model):
    __tablename__ = "notes"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False,
        index=True
    )
    title = db.Column(db.String(200), nullable=False)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )


class Quiz(db.Model):
    __tablename__ = "quizzes"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False,
        index=True
    )
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, default="")
    questions = db.Column(db.JSON, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class QuizAttempt(db.Model):
    __tablename__ = "quiz_attempts"

    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(
        db.Integer,
        db.ForeignKey("quizzes.id"),
        nullable=False,
        index=True
    )
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False,
        index=True
    )
    score = db.Column(db.Integer, nullable=False)
    total_questions = db.Column(db.Integer, nullable=False)
    answers = db.Column(db.JSON, nullable=False)
    attempted_at = db.Column(db.DateTime, default=datetime.utcnow)

class Flashcard(db.Model):
    __tablename__ = "flashcards"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    subject = db.Column(db.String(100), nullable=False)
    question = db.Column(db.Text, nullable=False)
    answer = db.Column(db.Text, nullable=False)

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )

# -------------------- ROLE-BASED ACCESS CONTROL --------------------

def roles_required(*allowed_roles):
    def decorator(function):
        @wraps(function)
        def wrapper(*args, **kwargs):
            user_id = get_jwt_identity()
            user = db.session.get(User, int(user_id))

            if not user:
                return jsonify({"msg": "User not found"}), 404

            if user.role not in allowed_roles:
                return jsonify({
                    "msg": "You do not have permission to access this resource"
                }), 403

            return function(*args, **kwargs)

        return wrapper
    return decorator


# -------------------- BASIC ROUTES --------------------

@app.route("/")
def home():
    return jsonify({"message": "Study Assistant API is running"})


@app.route("/api/health")
def health():
    return jsonify({
        "status": "success",
        "message": "Flask backend is connected"
    })


# -------------------- AUTHENTICATION --------------------

@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:
        return jsonify({"msg": "All fields are required"}), 400

    if len(password) < 8:
        return jsonify({
            "msg": "Password must contain at least 8 characters"
        }), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"msg": "Email already registered"}), 409

    user = User(
        name=name,
        email=email,
        password_hash=generate_password_hash(password),
        role="student"
    )

    try:
        db.session.add(user)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Registration successful"
        }), 201

    except Exception:
        db.session.rollback()
        return jsonify({"msg": "Registration failed"}), 500


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({"msg": "Email and password are required"}), 400

    user = User.query.filter_by(email=email).first()

    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({"msg": "Invalid email or password"}), 401

    access_token = create_access_token(identity=str(user.id))

    return jsonify({
        "status": "success",
        "access_token": access_token,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    }), 200


@app.route("/api/profile", methods=["GET"])
@jwt_required()
def profile():
    user_id = get_jwt_identity()
    user = db.session.get(User, int(user_id))

    if not user:
        return jsonify({"msg": "User not found"}), 404

    return jsonify({
        "status": "success",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    }), 200


# -------------------- TEACHER DASHBOARD API --------------------

@app.route("/api/teacher/dashboard", methods=["GET"])
@jwt_required()
@roles_required("teacher", "admin")
def teacher_dashboard():
    return jsonify({
        "status": "success",
        "message": "Welcome to the Teacher Dashboard!"
    }), 200


# -------------------- STUDY MATERIALS --------------------

# Only teachers and admins can upload PDFs.

@app.route("/api/materials", methods=["POST"])
@jwt_required()
@roles_required("teacher", "admin")
def upload_material():
    user_id = int(get_jwt_identity())

    if "file" not in request.files:
        return jsonify({"msg": "No file provided"}), 400

    file = request.files["file"]

    if not file.filename:
        return jsonify({"msg": "Please select a file"}), 400

    original_filename = secure_filename(file.filename)

    if not original_filename.lower().endswith(".pdf"):
        return jsonify({"msg": "Only PDF files are allowed"}), 400

    if file.read(5) != b"%PDF-":
        return jsonify({"msg": "Invalid PDF file"}), 400

    file.seek(0)

    stored_filename = f"{uuid.uuid4().hex}.pdf"
    file_path = os.path.join(
        app.config["UPLOAD_FOLDER"],
        stored_filename
    )

    try:
        file.save(file_path)

        material = StudyMaterial(
            user_id=user_id,
            original_filename=original_filename,
            stored_filename=stored_filename
        )

        db.session.add(material)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Study material uploaded successfully",
            "material": {
                "id": material.id,
                "filename": material.original_filename,
                "uploaded_at": material.uploaded_at.isoformat()
            }
        }), 201

    except Exception:
        db.session.rollback()

        if os.path.exists(file_path):
            os.remove(file_path)

        return jsonify({"msg": "File upload failed"}), 500


# Logged-in students and teachers can view all materials.

@app.route("/api/materials", methods=["GET"])
@jwt_required()
def get_materials():
    materials = StudyMaterial.query.order_by(
        StudyMaterial.uploaded_at.desc()
    ).all()

    return jsonify({
        "status": "success",
        "materials": [
            {
                "id": item.id,
                "filename": item.original_filename,
                "uploaded_at": item.uploaded_at.isoformat()
            }
            for item in materials
        ]
    }), 200


# Logged-in students and teachers can download materials.

@app.route(
    "/api/materials/<int:material_id>/download",
    methods=["GET"]
)
@jwt_required()
def download_material(material_id):
    material = db.session.get(StudyMaterial, material_id)

    if not material:
        return jsonify({"msg": "Study material not found"}), 404

    return send_from_directory(
        app.config["UPLOAD_FOLDER"],
        material.stored_filename,
        as_attachment=True,
        download_name=material.original_filename
    )


# Only teachers and admins can delete materials.
# Teachers can delete their own uploads. Admins can delete any upload.

@app.route("/api/materials/<int:material_id>", methods=["DELETE"])
@jwt_required()
@roles_required("teacher", "admin")
def delete_material(material_id):
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    material = db.session.get(StudyMaterial, material_id)

    if not material:
        return jsonify({"msg": "Study material not found"}), 404

    if user.role != "admin" and material.user_id != user_id:
        return jsonify({
            "msg": "You can only delete materials uploaded by you"
        }), 403

    file_path = os.path.join(
        app.config["UPLOAD_FOLDER"],
        material.stored_filename
    )

    try:
        db.session.delete(material)
        db.session.commit()

        if os.path.exists(file_path):
            os.remove(file_path)

        return jsonify({
            "status": "success",
            "message": "Study material deleted successfully"
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({"msg": "Could not delete study material"}), 500


# -------------------- MY NOTES --------------------

@app.route("/api/notes", methods=["POST"])
@jwt_required()
def create_note():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}

    title = data.get("title", "").strip()
    content = data.get("content", "").strip()

    if not title or not content:
        return jsonify({
            "msg": "Title and content are required"
        }), 400

    note = Note(
        user_id=user_id,
        title=title,
        content=content
    )

    try:
        db.session.add(note)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Note created successfully",
            "note": {
                "id": note.id,
                "title": note.title,
                "content": note.content,
                "created_at": note.created_at.isoformat(),
                "updated_at": note.updated_at.isoformat()
            }
        }), 201

    except Exception:
        db.session.rollback()
        return jsonify({"msg": "Could not create note"}), 500


@app.route("/api/notes", methods=["GET"])
@jwt_required()
def get_notes():
    user_id = int(get_jwt_identity())

    notes = Note.query.filter_by(
        user_id=user_id
    ).order_by(Note.updated_at.desc()).all()

    return jsonify({
        "status": "success",
        "notes": [
            {
                "id": note.id,
                "title": note.title,
                "content": note.content,
                "created_at": note.created_at.isoformat(),
                "updated_at": note.updated_at.isoformat()
            }
            for note in notes
        ]
    }), 200


@app.route("/api/notes/<int:note_id>", methods=["PUT"])
@jwt_required()
def update_note(note_id):
    user_id = int(get_jwt_identity())

    note = Note.query.filter_by(
        id=note_id,
        user_id=user_id
    ).first()

    if not note:
        return jsonify({"msg": "Note not found"}), 404

    data = request.get_json(silent=True) or {}

    title = data.get("title")
    content = data.get("content")

    if title is not None:
        title = title.strip()
        if not title:
            return jsonify({"msg": "Title cannot be empty"}), 400
        note.title = title

    if content is not None:
        content = content.strip()
        if not content:
            return jsonify({"msg": "Content cannot be empty"}), 400
        note.content = content

    note.updated_at = datetime.utcnow()

    try:
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Note updated successfully",
            "note": {
                "id": note.id,
                "title": note.title,
                "content": note.content,
                "created_at": note.created_at.isoformat(),
                "updated_at": note.updated_at.isoformat()
            }
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({"msg": "Could not update note"}), 500


@app.route("/api/notes/<int:note_id>", methods=["DELETE"])
@jwt_required()
def delete_note(note_id):
    user_id = int(get_jwt_identity())

    note = Note.query.filter_by(
        id=note_id,
        user_id=user_id
    ).first()

    if not note:
        return jsonify({"msg": "Note not found"}), 404

    try:
        db.session.delete(note)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Note deleted successfully"
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({"msg": "Could not delete note"}), 500

# -------------------- QUIZZES --------------------

@app.route("/api/quizzes", methods=["POST"])
@jwt_required()
@roles_required("teacher", "admin")
def create_quiz():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}

    title = data.get("title", "").strip()
    description = data.get("description", "").strip()
    questions = data.get("questions")

    if not title:
        return jsonify({"msg": "Quiz title is required"}), 400

    if not isinstance(questions, list) or not questions:
        return jsonify({"msg": "At least one question is required"}), 400

    for question in questions:
        if not isinstance(question, dict):
            return jsonify({"msg": "Invalid question format"}), 400

        question_text = question.get("question")
        options = question.get("options")
        answer_index = question.get("answer_index")

        if not isinstance(question_text, str) or not question_text.strip():
            return jsonify({"msg": "Question text is required"}), 400

        if not isinstance(options, list) or len(options) < 2:
            return jsonify({
                "msg": "Each question must have at least two options"
            }), 400

        if not all(isinstance(option, str) and option.strip() for option in options):
            return jsonify({"msg": "All options must contain text"}), 400

        if (
            not isinstance(answer_index, int)
            or isinstance(answer_index, bool)
            or answer_index < 0
            or answer_index >= len(options)
        ):
            return jsonify({
                "msg": "Invalid correct answer index"
            }), 400

    quiz = Quiz(
        user_id=user_id,
        title=title,
        description=description,
        questions=questions
    )

    try:
        db.session.add(quiz)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Quiz created successfully",
            "quiz": {
                "id": quiz.id,
                "title": quiz.title,
                "description": quiz.description,
                "question_count": len(quiz.questions),
                "created_at": quiz.created_at.isoformat()
            }
        }), 201

    except Exception:
        db.session.rollback()
        return jsonify({"msg": "Could not create quiz"}), 500


@app.route("/api/quizzes", methods=["GET"])
@jwt_required()
def get_quizzes():
    quizzes = Quiz.query.order_by(Quiz.created_at.desc()).all()

    return jsonify({
        "status": "success",
        "quizzes": [
            {
                "id": quiz.id,
                "title": quiz.title,
                "description": quiz.description,
                "question_count": len(quiz.questions),
                "created_at": quiz.created_at.isoformat()
            }
            for quiz in quizzes
        ]
    }), 200


@app.route("/api/quizzes/<int:quiz_id>", methods=["GET"])
@jwt_required()
def get_quiz(quiz_id):
    quiz = db.session.get(Quiz, quiz_id)

    if not quiz:
        return jsonify({"msg": "Quiz not found"}), 404

    safe_questions = [
        {
            "question": question["question"],
            "options": question["options"]
        }
        for question in quiz.questions
    ]

    return jsonify({
        "status": "success",
        "quiz": {
            "id": quiz.id,
            "title": quiz.title,
            "description": quiz.description,
            "questions": safe_questions
        }
    }), 200


@app.route("/api/quizzes/<int:quiz_id>/submit", methods=["POST"])
@jwt_required()
def submit_quiz(quiz_id):
    user_id = int(get_jwt_identity())
    quiz = db.session.get(Quiz, quiz_id)

    if not quiz:
        return jsonify({"msg": "Quiz not found"}), 404

    data = request.get_json(silent=True) or {}
    answers = data.get("answers")

    if not isinstance(answers, list):
        return jsonify({
            "msg": "Answers must be provided as a list"
        }), 400

    if len(answers) != len(quiz.questions):
        return jsonify({
            "msg": "Please provide one answer for each question"
        }), 400

    score = 0
    results = []

    for index, question in enumerate(quiz.questions):
        selected_answer = answers[index]
        correct_answer = question["answer_index"]

        if selected_answer is not None:
            if (
                not isinstance(selected_answer, int)
                or isinstance(selected_answer, bool)
                or selected_answer < 0
                or selected_answer >= len(question["options"])
            ):
                return jsonify({
                    "msg": f"Invalid answer for question {index + 1}"
                }), 400

        is_correct = selected_answer == correct_answer

        if is_correct:
            score += 1

        results.append({
            "question": question["question"],
            "selected_answer": selected_answer,
            "correct_answer": correct_answer,
            "is_correct": is_correct
        })

    attempt = QuizAttempt(
        quiz_id=quiz.id,
        user_id=user_id,
        score=score,
        total_questions=len(quiz.questions),
        answers=answers
    )

    try:
        db.session.add(attempt)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Quiz submitted successfully",
            "result": {
                "attempt_id": attempt.id,
                "quiz_title": quiz.title,
                "score": score,
                "total_questions": len(quiz.questions),
                "percentage": round(
                    (score / len(quiz.questions)) * 100,
                    2
                ),
                "answers": results
            }
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({"msg": "Could not submit quiz"}), 500


# -------------------- STUDENT QUIZ ATTEMPTS --------------------

@app.route("/api/quiz-attempts", methods=["GET"])
@jwt_required()
def get_quiz_attempts():
    user_id = int(get_jwt_identity())

    attempts = QuizAttempt.query.filter_by(
        user_id=user_id
    ).order_by(QuizAttempt.attempted_at.desc()).all()

    return jsonify({
        "status": "success",
        "attempts": [
            {
                "id": attempt.id,
                "quiz_id": attempt.quiz_id,
                "quiz_title": db.session.get(
                    Quiz, attempt.quiz_id
                ).title,
                "score": attempt.score,
                "total_questions": attempt.total_questions,
                "percentage": round(
                    (attempt.score / attempt.total_questions) * 100,
                    2
                ),
                "attempted_at": attempt.attempted_at.isoformat()
            }
            for attempt in attempts
        ]
    }), 200


# -------------------- FLASHCARDS API --------------------

# Teachers and admins can create flashcards.

@app.route("/api/flashcards", methods=["POST"])
@jwt_required()
@roles_required("teacher", "admin")
def create_flashcard():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}

    subject = data.get("subject", "").strip()
    question = data.get("question", "").strip()
    answer = data.get("answer", "").strip()

    if not subject or not question or not answer:
        return jsonify({
            "msg": "Subject, question and answer are required"
        }), 400

    flashcard = Flashcard(
        user_id=user_id,
        subject=subject,
        question=question,
        answer=answer
    )

    try:
        db.session.add(flashcard)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Flashcard created successfully",
            "flashcard": {
                "id": flashcard.id,
                "subject": flashcard.subject,
                "question": flashcard.question,
                "answer": flashcard.answer,
                "created_at": flashcard.created_at.isoformat()
            }
        }), 201

    except Exception:
        db.session.rollback()
        return jsonify({
            "msg": "Could not create flashcard"
        }), 500


# Logged-in users can view flashcards.
# Students see all flashcards.
# Teachers see their own flashcards.
# Admins see all flashcards.

@app.route("/api/flashcards", methods=["GET"])
@jwt_required()
def get_flashcards():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"msg": "User not found"}), 404

    query = Flashcard.query

    if user.role == "teacher":
        query = query.filter_by(user_id=user_id)

    flashcards = query.order_by(
        Flashcard.created_at.desc()
    ).all()

    return jsonify({
        "status": "success",
        "total_flashcards": len(flashcards),
        "flashcards": [
            {
                "id": card.id,
                "subject": card.subject,
                "question": card.question,
                "answer": card.answer,
                "created_at": card.created_at.isoformat()
            }
            for card in flashcards
        ]
    }), 200


# Teachers can update their own flashcards.
# Admins can update any flashcard.

@app.route("/api/flashcards/<int:flashcard_id>", methods=["PUT"])
@jwt_required()
@roles_required("teacher", "admin")
def update_flashcard(flashcard_id):
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    flashcard = db.session.get(Flashcard, flashcard_id)

    if not flashcard:
        return jsonify({"msg": "Flashcard not found"}), 404

    if user.role != "admin" and flashcard.user_id != user_id:
        return jsonify({
            "msg": "You can only update your own flashcards"
        }), 403

    data = request.get_json(silent=True) or {}

    subject = data.get("subject")
    question = data.get("question")
    answer = data.get("answer")

    if subject is not None:
        subject = subject.strip()
        if not subject:
            return jsonify({"msg": "Subject cannot be empty"}), 400
        flashcard.subject = subject

    if question is not None:
        question = question.strip()
        if not question:
            return jsonify({"msg": "Question cannot be empty"}), 400
        flashcard.question = question

    if answer is not None:
        answer = answer.strip()
        if not answer:
            return jsonify({"msg": "Answer cannot be empty"}), 400
        flashcard.answer = answer

    try:
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Flashcard updated successfully"
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "msg": "Could not update flashcard"
        }), 500


# Teachers can delete their own flashcards.
# Admins can delete any flashcard.

@app.route("/api/flashcards/<int:flashcard_id>", methods=["DELETE"])
@jwt_required()
@roles_required("teacher", "admin")
def delete_flashcard(flashcard_id):
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    flashcard = db.session.get(Flashcard, flashcard_id)

    if not flashcard:
        return jsonify({"msg": "Flashcard not found"}), 404

    if user.role != "admin" and flashcard.user_id != user_id:
        return jsonify({
            "msg": "You can only delete your own flashcards"
        }), 403

    try:
        db.session.delete(flashcard)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Flashcard deleted successfully"
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "msg": "Could not delete flashcard"
        }), 500


# -------------------- STUDENT PROGRESS API --------------------

@app.route("/api/student/progress", methods=["GET"])
@jwt_required()
@roles_required("student")
def student_progress():
    user_id = int(get_jwt_identity())

    try:
        # Get all quiz attempts made by the logged-in student
        attempts = (
            db.session.query(QuizAttempt, Quiz)
            .join(Quiz, QuizAttempt.quiz_id == Quiz.id)
            .filter(QuizAttempt.user_id == user_id)
            .order_by(QuizAttempt.attempted_at.desc())
            .all()
        )

        total_attempts = len(attempts)

        # Calculate percentage for each attempt
        progress_data = []

        for attempt, quiz in attempts:
            percentage = (
                round((attempt.score / attempt.total_questions) * 100, 2)
                if attempt.total_questions > 0 else 0
            )

            progress_data.append({
                "attempt_id": attempt.id,
                "quiz_id": quiz.id,
                "quiz_title": quiz.title,
                "score": attempt.score,
                "total_questions": attempt.total_questions,
                "percentage": percentage,
                "attempted_at": attempt.attempted_at.isoformat()
            })

        # Calculate overall statistics
        percentages = [
            item["percentage"] for item in progress_data
        ]

        average_score = (
            round(sum(percentages) / total_attempts, 2)
            if total_attempts > 0 else 0
        )

        best_score = max(percentages) if percentages else 0

        # Latest five quiz attempts
        recent_activity = progress_data[:5]

        # Latest ten attempts, displayed oldest to newest
        progress_history = list(reversed(progress_data[:10]))

        return jsonify({
            "status": "success",
            "message": "Student progress loaded successfully",
            "progress": {
                "total_attempts": total_attempts,
                "unique_quizzes_attempted": len({
                    item["quiz_id"] for item in progress_data
                }),
                "average_score": average_score,
                "best_score": best_score,
                "recent_activity": recent_activity,
                "progress_history": progress_history
            }
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "status": "error",
            "message": "Unable to load student progress"
        }), 500



# -------------------- ADMIN DASHBOARD API --------------------

@app.route("/api/admin/dashboard", methods=["GET"])
@jwt_required()
@roles_required("admin")
def admin_dashboard():
    try:
        total_users = User.query.count()
        total_students = User.query.filter_by(role="student").count()
        total_teachers = User.query.filter_by(role="teacher").count()
        total_admins = User.query.filter_by(role="admin").count()
        total_materials = StudyMaterial.query.count()
        total_quizzes = Quiz.query.count()
        total_attempts = QuizAttempt.query.count()

        return jsonify({
            "status": "success",
            "message": "Admin dashboard data loaded successfully",
            "statistics": {
                "total_users": total_users,
                "total_students": total_students,
                "total_teachers": total_teachers,
                "total_admins": total_admins,
                "total_materials": total_materials,
                "total_quizzes": total_quizzes,
                "total_attempts": total_attempts
            }
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "status": "error",
            "message": "Unable to load admin dashboard"
        }), 500


# -------------------- ADMIN USER MANAGEMENT API --------------------

@app.route("/api/admin/users", methods=["GET"])
@jwt_required()
@roles_required("admin")
def admin_get_users():
    try:
        users = User.query.order_by(User.id.asc()).all()

        return jsonify({
            "status": "success",
            "total_users": len(users),
            "users": [
                {
                    "id": user.id,
                    "name": user.name,
                    "email": user.email,
                    "role": user.role
                }
                for user in users
            ]
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "status": "error",
            "message": "Unable to load users"
        }), 500


# -------------------- ADMIN UPDATE USER ROLE API --------------------

@app.route("/api/admin/users/<int:user_id>/role", methods=["PATCH"])
@jwt_required()
@roles_required("admin")
def admin_update_user_role(user_id):
    data = request.get_json(silent=True) or {}

    role = data.get("role")

    # Validate the requested role
    if not isinstance(role, str):
        return jsonify({"msg": "A valid role is required"}), 400

    role = role.strip().lower()

    if role not in ["student", "teacher"]:
        return jsonify({
            "msg": "Role must be either student or teacher"
        }), 400

    # Find the target user
    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"msg": "User not found"}), 404

    # Protect admin accounts
    if user.role == "admin":
        return jsonify({
            "msg": "Admin accounts cannot be modified"
        }), 403

    try:
        user.role = role
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "User role updated successfully",
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "role": user.role
            }
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "msg": "Could not update user role"
        }), 500


# -------------------- TEACHER STUDENT PERFORMANCE --------------------

@app.route("/api/teacher/performance", methods=["GET"])
@jwt_required()
@roles_required("teacher", "admin")
def teacher_performance():
    user_id = int(get_jwt_identity())
    current_user = db.session.get(User, user_id)

    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    # Teachers can view attempts for quizzes they created.
    # Admins can view attempts for all quizzes.
    query = (
        db.session.query(QuizAttempt, User, Quiz)
        .join(User, QuizAttempt.user_id == User.id)
        .join(Quiz, QuizAttempt.quiz_id == Quiz.id)
    )

    if current_user.role != "admin":
        query = query.filter(Quiz.user_id == user_id)

    attempts = query.order_by(
        QuizAttempt.attempted_at.desc()
    ).all()

    return jsonify({
        "status": "success",
        "attempts": [
            {
                "id": attempt.id,
                "student_name": student.name,
                "student_email": student.email,
                "quiz_id": quiz.id,
                "quiz_title": quiz.title,
                "score": attempt.score,
                "total_questions": attempt.total_questions,
                "percentage": round(
                    (attempt.score / attempt.total_questions) * 100,
                    2
                ) if attempt.total_questions else 0,
                "attempted_at": attempt.attempted_at.isoformat()
            }
            for attempt, student, quiz in attempts
        ]
    }), 200


# -------------------- ERROR HANDLERS --------------------

@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "msg": "File is too large. Maximum allowed size is 10 MB."
    }), 413


# -------------------- START APPLICATION --------------------

if __name__ == "__main__":
    with app.app_context():
        db.create_all()

    app.run(debug=True, port=5000)