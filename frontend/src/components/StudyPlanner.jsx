
import { useEffect, useState } from "react";
import axios from "axios";
import {
  CalendarDays, Clock3, Plus, Trash2, Sparkles, CheckCircle2,
  Circle, RefreshCw, BookOpen, AlertCircle, GraduationCap,
  ListChecks, Target
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000";

function StudyPlanner() {
  const [subjects, setSubjects] = useState([]);
  const [plans, setPlans] = useState([]);
  const [subjectName, setSubjectName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [availableHours, setAvailableHours] = useState("3");
  const [planDate, setPlanDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [addingSubject, setAddingSubject] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const token = sessionStorage.getItem("access_token");
  const headers = { Authorization: `Bearer ${token}` };

  const loadPlannerData = async () => {
    setLoading(true);
    setError("");

    try {
      const [subjectResponse, planResponse] = await Promise.all([
        axios.get(`${API_URL}/api/planner/subjects`, { headers }),
        axios.get(`${API_URL}/api/planner/plans`, { headers }),
      ]);

      const subjectData = subjectResponse.data;
      const planData = planResponse.data;

      setSubjects(
        Array.isArray(subjectData)
          ? subjectData
          : subjectData.subjects || subjectData.data?.subjects || []
      );

      setPlans(
        Array.isArray(planData)
          ? planData
          : planData.plans || planData.data?.plans || []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load study planner data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlannerData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addSubject = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!subjectName.trim() || !examDate) {
      setError("Enter the subject name and exam date.");
      return;
    }

    setAddingSubject(true);

    try {
      await axios.post(
        `${API_URL}/api/planner/subjects`,
        {
          name: subjectName.trim(),
          exam_date: examDate
        },
        { headers }
      );

      setSubjectName("");
      setExamDate("");
      setMessage("Subject added successfully.");

      await loadPlannerData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add subject.");
    } finally {
      setAddingSubject(false);
    }
  };

  const deleteSubject = async (subjectId) => {
    if (!window.confirm("Delete this subject?")) return;

    setError("");
    setMessage("");

    try {
      await axios.delete(
        `${API_URL}/api/planner/subjects/${subjectId}`,
        { headers }
      );

      setMessage("Subject deleted.");
      await loadPlannerData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete subject.");
    }
  };

  const generatePlan = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (subjects.length === 0) {
      setError("Add at least one subject before generating a plan.");
      return;
    }

    setGenerating(true);

    try {
      await axios.post(
        `${API_URL}/api/planner/generate`,
        {
          available_hours: Number(availableHours),
          plan_date: planDate,
        },
        { headers }
      );

      setMessage("Your study plan has been generated.");
      await loadPlannerData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Could not generate the study plan."
      );
    } finally {
      setGenerating(false);
    }
  };

  const updateTask = async (taskId, completed) => {
    setError("");

    try {
      await axios.patch(
        `${API_URL}/api/planner/tasks/${taskId}`,
        { completed },
        { headers }
      );

      await loadPlannerData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Could not update task status."
      );
    }
  };

  const getPlanTasks = (plan) => {
    if (Array.isArray(plan.tasks)) return plan.tasks;

    if (typeof plan.tasks === "string") {
      try {
        return JSON.parse(plan.tasks);
      } catch {
        return [];
      }
    }

    return [];
  };

  const formatDate = (value) => {
    if (!value) return "Date not available";

    const datePart = String(value).slice(0, 10);
    const parsed = new Date(`${datePart}T00:00:00`);

    return Number.isNaN(parsed.getTime())
      ? datePart
      : parsed.toLocaleDateString(undefined, {
          day: "numeric",
          month: "short",
          year: "numeric"
        });
  };

  const getProgress = (tasks) =>
    tasks.length
      ? Math.round(
          (tasks.filter((task) => task.completed).length / tasks.length) * 100
        )
      : 0;

  return (
    <div className="planner-page">

      <style>{`

        /* =========================
           THEME VARIABLES
        ========================= */

        .planner-page {
          --planner-bg: #ffffff;
          --planner-bg-secondary: #f8fafc;
          --planner-text: #1e293b;
          --planner-heading: #172554;
          --planner-muted: #64748b;
          --planner-border: #e2e8f0;
          --planner-input: #ffffff;
          --planner-subject-bg: #f8fafc;
          --planner-task-bg: #f8fafc;
          --planner-divider: #f1f5f9;
          --planner-shadow: rgba(15, 23, 42, 0.035);

          width: 100%;
          max-width: 1400px;
          margin: 0 auto;
          color: var(--planner-text);
        }

        :root[data-theme="dark"] .planner-page {
          --planner-bg: #1e293b;
          --planner-bg-secondary: #334155;
          --planner-text: #f1f5f9;
          --planner-heading: #f1f5f9;
          --planner-muted: #cbd5e1;
          --planner-border: #475569;
          --planner-input: #334155;
          --planner-subject-bg: #334155;
          --planner-task-bg: #334155;
          --planner-divider: #475569;
          --planner-shadow: rgba(0, 0, 0, 0.15);
        }

        .planner-page * {
          box-sizing: border-box;
        }

        /* =========================
           HEADER
        ========================= */

        .planner-heading {
          margin-bottom: 24px;
        }

        .planner-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #2563eb;
          background: #eff6ff;
          border: 1px solid #dbeafe;
          border-radius: 999px;
          padding: 6px 11px;
          font-size: 12px;
          font-weight: 700;
          margin-bottom: 12px;
        }

        .planner-title {
          font-size: 26px;
          line-height: 1.25;
          font-weight: 750;
          letter-spacing: -0.5px;
          color: var(--planner-heading);
          margin: 0;
        }

        .planner-subtitle {
          color: var(--planner-muted);
          font-size: 14px;
          margin: 8px 0 0;
          line-height: 1.6;
        }

        /* =========================
           ALERT MESSAGES
        ========================= */

        .planner-alert {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 12px 14px;
          border-radius: 12px;
          font-size: 13px;
          margin: 0 0 16px;
        }

        .planner-error {
          color: #b91c1c;
          background: #fef2f2;
          border: 1px solid #fecaca;
        }

        .planner-success {
          color: #047857;
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
        }

        :root[data-theme="dark"] .planner-error {
          color: #fca5a5;
          background: #451a1a;
          border-color: #7f1d1d;
        }

        :root[data-theme="dark"] .planner-success {
          color: #6ee7b7;
          background: #064e3b;
          border-color: #047857;
        }

        /* =========================
           MAIN GRID AND CARDS
        ========================= */

        .planner-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
          align-items: start;
        }

        .planner-card {
          background: var(--planner-bg);
          color: var(--planner-text);
          border: 1px solid var(--planner-border);
          border-radius: 16px;
          padding: 22px;
          box-shadow: 0 3px 12px var(--planner-shadow);
          min-width: 0;
        }

        .planner-card-head {
          display: flex;
          align-items: center;
          gap: 11px;
          margin: 0 0 19px;
        }

        .planner-icon {
          display: grid;
          place-items: center;
          width: 40px;
          height: 40px;
          border-radius: 12px;
          color: #2563eb;
          background: #eff6ff;
          flex: 0 0 auto;
        }

        .planner-icon.purple {
          color: #7c3aed;
          background: #f5f3ff;
        }

        .planner-card-title {
          font-size: 16px;
          font-weight: 700;
          color: var(--planner-text);
          margin: 0;
        }

        .planner-card-caption {
          font-size: 12px;
          color: var(--planner-muted);
          margin: 3px 0 0;
        }

        /* =========================
           FORMS
        ========================= */

        .planner-form {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .planner-field label {
          display: block;
          font-size: 13px;
          font-weight: 650;
          color: var(--planner-muted);
          margin: 0 0 7px;
        }

        .planner-field input {
          display: block;
          width: 100%;
          height: 43px;
          border: 1px solid var(--planner-border);
          border-radius: 9px;
          background: var(--planner-input);
          color: var(--planner-text);
          padding: 0 12px;
          font: inherit;
          font-size: 14px;
          outline: none;
          color-scheme: light;
          transition: border-color 0.15s, box-shadow 0.15s;
        }

        :root[data-theme="dark"] .planner-field input {
          color-scheme: dark;
        }

        .planner-field input:focus {
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.13);
        }

        .planner-button {
          display: inline-flex;
          justify-content: center;
          align-items: center;
          gap: 8px;
          min-height: 41px;
          border: 0;
          border-radius: 9px;
          padding: 0 15px;
          color: #ffffff;
          background: #2563eb;
          font-size: 13px;
          font-weight: 650;
          cursor: pointer;
          transition: background 0.15s, transform 0.15s;
        }

        .planner-button:hover:not(:disabled) {
          background: #1d4ed8;
          transform: translateY(-1px);
        }

        .planner-button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .planner-button.purple-button {
          background: #7c3aed;
        }

        .planner-button.purple-button:hover:not(:disabled) {
          background: #6d28d9;
        }

        .planner-hint {
          color: var(--planner-muted);
          font-size: 12px;
          line-height: 1.6;
          margin: 0;
        }

        .planner-divider {
          height: 1px;
          background: var(--planner-divider);
          margin: 21px 0 17px;
        }

        /* =========================
           SUBJECTS
        ========================= */

        .planner-subjects-title {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          font-size: 13px;
          font-weight: 700;
          margin: 0 0 12px;
          color: var(--planner-text);
        }

        .planner-count {
          color: #2563eb;
          background: #eff6ff;
          padding: 3px 8px;
          border-radius: 999px;
          font-size: 11px;
        }

        .planner-subject-list {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .planner-subject {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          border: 1px solid var(--planner-border);
          border-radius: 11px;
          padding: 12px;
          background: var(--planner-subject-bg);
        }

        .planner-subject-name {
          font-size: 13px;
          font-weight: 650;
          color: var(--planner-text);
          margin: 0 0 5px;
        }

        .planner-subject-date {
          display: flex;
          align-items: center;
          gap: 5px;
          color: var(--planner-muted);
          font-size: 11px;
          margin: 0;
        }

        .planner-icon-button {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          flex: 0 0 auto;
          border: 0;
          border-radius: 8px;
          color: #dc2626;
          background: #fff1f2;
          cursor: pointer;
        }

        .planner-icon-button:hover {
          background: #ffe4e6;
        }

        .planner-empty {
          color: var(--planner-muted);
          background: var(--planner-bg-secondary);
          border: 1px dashed var(--planner-border);
          border-radius: 10px;
          padding: 18px;
          text-align: center;
          font-size: 13px;
        }

        /* =========================
           STUDY PLANS
        ========================= */

        .planner-plans {
          margin-top: 20px;
        }

        .planner-plans-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 18px;
        }

        .planner-plans-title {
          font-size: 17px;
          font-weight: 750;
          margin: 0;
          color: var(--planner-text);
        }

        .planner-plans-caption {
          font-size: 12px;
          color: var(--planner-muted);
          margin: 5px 0 0;
        }

        .planner-refresh {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          border: 1px solid var(--planner-border);
          border-radius: 9px;
          color: var(--planner-muted);
          background: var(--planner-bg);
          cursor: pointer;
        }

        .planner-refresh:hover {
          background: var(--planner-bg-secondary);
          color: #2563eb;
        }

        .planner-plan {
          border: 1px solid var(--planner-border);
          border-radius: 13px;
          padding: 17px;
          background: var(--planner-bg);
        }

        .planner-plan + .planner-plan {
          margin-top: 14px;
        }

        .planner-plan-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 14px;
        }

        .planner-plan-date {
          font-size: 14px;
          font-weight: 750;
          color: var(--planner-text);
          margin: 0 0 6px;
        }

        .planner-hours {
          display: flex;
          align-items: center;
          gap: 5px;
          color: var(--planner-muted);
          font-size: 11px;
          margin: 0;
        }

        .planner-progress-label {
          color: #2563eb;
          background: #eff6ff;
          border-radius: 999px;
          padding: 6px 10px;
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
        }

        .planner-progress-track {
          height: 6px;
          background: var(--planner-border);
          border-radius: 99px;
          overflow: hidden;
          margin: 0 0 15px;
        }

        .planner-progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #3b82f6, #8b5cf6);
          border-radius: 99px;
          transition: width 0.2s;
        }

        /* =========================
           TASKS
        ========================= */

        .planner-task-list {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .planner-task {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 13px;
          border: 1px solid var(--planner-border);
          border-radius: 11px;
          background: var(--planner-task-bg);
        }

        .planner-task.done {
          background: #f0fdf4;
          border-color: #bbf7d0;
        }

        .planner-task-check {
          display: grid;
          place-items: center;
          flex: 0 0 auto;
          border: 0;
          padding: 0;
          margin-top: 1px;
          color: #94a3b8;
          background: transparent;
          cursor: pointer;
        }

        .planner-task-check:disabled {
          cursor: not-allowed;
          opacity: 0.5;
        }

        .planner-task.done .planner-task-check {
          color: #16a34a;
        }

        .planner-task-content {
          flex: 1;
          min-width: 0;
        }

        .planner-task-title {
          color: var(--planner-text);
          font-size: 13px;
          font-weight: 700;
          margin: 0;
        }

        .planner-task.done .planner-task-title {
          color: #15803d;
          text-decoration: line-through;
        }

        .planner-task-description {
          color: var(--planner-muted);
          font-size: 12px;
          line-height: 1.55;
          margin: 5px 0 0;
        }

        .planner-task-time {
          display: flex;
          align-items: center;
          gap: 5px;
          color: var(--planner-muted);
          font-size: 11px;
          margin: 8px 0 0;
        }

        :root[data-theme="dark"] .planner-task.done {
          background: #123b2d;
          border-color: #166534;
        }

        :root[data-theme="dark"] .planner-task.done .planner-task-title {
          color: #86efac;
        }

        /* =========================
           LOADING
        ========================= */

        .planner-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 25px;
          color: var(--planner-muted);
          font-size: 13px;
        }

        /* =========================
           RESPONSIVE DESIGN
        ========================= */

        @media (max-width: 850px) {
          .planner-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 560px) {
          .planner-card {
            padding: 16px;
          }

          .planner-title {
            font-size: 22px;
          }

          .planner-plan {
            padding: 13px;
          }

          .planner-plan-top {
            flex-direction: column;
          }
        }

      `}</style>

      {/* PAGE HEADER */}

      <header className="planner-heading">
        <div className="planner-eyebrow">
          <GraduationCap size={14} />
          PERSONAL STUDY WORKSPACE
        </div>

        <h2 className="planner-title">AI Study Planner</h2>

        <p className="planner-subtitle">
          Organize your subjects, prepare for upcoming exams,
          and build a daily study timetable.
        </p>
      </header>

      {/* ALERT MESSAGES */}

      {error && (
        <div className="planner-alert planner-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="planner-alert planner-success">
          <CheckCircle2 size={18} />
          <span>{message}</span>
        </div>
      )}

      {/* MAIN GRID */}

      <div className="planner-grid">

        {/* SUBJECT MANAGEMENT */}

        <section className="planner-card">

          <div className="planner-card-head">
            <div className="planner-icon">
              <BookOpen size={20} />
            </div>

            <div>
              <h3 className="planner-card-title">Your subjects</h3>
              <p className="planner-card-caption">
                Add subjects and their exam dates
              </p>
            </div>
          </div>

          <form onSubmit={addSubject} className="planner-form">

            <div className="planner-field">
              <label htmlFor="planner-subject">Subject name</label>

              <input
                id="planner-subject"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="e.g. Python Programming"
                maxLength={100}
                required
              />
            </div>

            <div className="planner-field">
              <label htmlFor="planner-exam-date">Exam date</label>

              <input
                id="planner-exam-date"
                type="date"
                value={examDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setExamDate(e.target.value)}
                required
              />
            </div>

            <div>
              <button
                type="submit"
                className="planner-button"
                disabled={addingSubject}
              >
                {addingSubject
                  ? <RefreshCw size={16} className="animate-spin" />
                  : <Plus size={17} />
                }

                {addingSubject ? "Adding..." : "Add subject"}
              </button>
            </div>

          </form>

          <div className="planner-divider" />

          <div className="planner-subjects-title">
            <span>My subjects</span>
            <span className="planner-count">
              {subjects.length} added
            </span>
          </div>

          {subjects.length === 0 ? (
            <div className="planner-empty">
              No subjects added yet. Add your first subject above.
            </div>
          ) : (
            <div className="planner-subject-list">

              {subjects.map((subject) => (
                <div key={subject.id} className="planner-subject">

                  <div>
                    <p className="planner-subject-name">
                      {subject.name}
                    </p>

                    <p className="planner-subject-date">
                      <CalendarDays size={13} />
                      Exam: {formatDate(subject.exam_date)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteSubject(subject.id)}
                    title="Delete subject"
                    aria-label={`Delete ${subject.name}`}
                    className="planner-icon-button"
                  >
                    <Trash2 size={16} />
                  </button>

                </div>
              ))}

            </div>
          )}

        </section>

        {/* GENERATE TIMETABLE */}

        <section className="planner-card">

          <div className="planner-card-head">
            <div className="planner-icon purple">
              <Sparkles size={20} />
            </div>

            <div>
              <h3 className="planner-card-title">
                Generate your timetable
              </h3>

              <p className="planner-card-caption">
                Create a plan around your available time
              </p>
            </div>
          </div>

          <form onSubmit={generatePlan} className="planner-form">

            <div className="planner-field">
              <label htmlFor="planner-plan-date">Plan date</label>

              <input
                id="planner-plan-date"
                type="date"
                value={planDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setPlanDate(e.target.value)}
                required
              />
            </div>

            <div className="planner-field">
              <label htmlFor="planner-hours">
                Daily available study hours
              </label>

              <input
                id="planner-hours"
                type="number"
                min="0.5"
                max="16"
                step="0.5"
                value={availableHours}
                onChange={(e) => setAvailableHours(e.target.value)}
                required
              />
            </div>

            <p className="planner-hint">
              Your subjects and exam dates help the planner
              prioritize what you should study.
            </p>

            <div>
              <button
                type="submit"
                disabled={generating || subjects.length === 0}
                className="planner-button purple-button"
              >
                {generating
                  ? <RefreshCw size={16} className="animate-spin" />
                  : <Sparkles size={16} />
                }

                {generating
                  ? "Generating your plan..."
                  : "Generate study plan"
                }
              </button>
            </div>

            {subjects.length === 0 && (
              <p className="planner-hint">
                Add at least one subject to enable plan generation.
              </p>
            )}

          </form>

        </section>

      </div>

      {/* MY STUDY PLANS */}

      <section className="planner-card planner-plans">

        <div className="planner-plans-head">

          <div
            className="planner-card-head"
            style={{ marginBottom: 0 }}
          >
            <div className="planner-icon">
              <ListChecks size={20} />
            </div>

            <div>
              <h3 className="planner-plans-title">
                My study plans
              </h3>

              <p className="planner-plans-caption">
                Track your daily study sessions and progress
              </p>
            </div>
          </div>

          <button
            onClick={loadPlannerData}
            type="button"
            className="planner-refresh"
            title="Refresh plans"
            aria-label="Refresh plans"
            disabled={loading}
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
          </button>

        </div>

        {loading ? (
          <div className="planner-loading">
            <RefreshCw size={17} className="animate-spin" />
            Loading your plans...
          </div>
        ) : plans.length === 0 ? (

          <div className="planner-empty">
            <Target
              size={22}
              style={{ margin: "0 auto 8px", color: "#94a3b8" }}
            />

            No study plans yet. Generate your first timetable above.
          </div>

        ) : (

          <div>

            {plans.map((plan) => {

              const tasks = getPlanTasks(plan);
              const completedCount = tasks.filter(
                (task) => task.completed
              ).length;

              const progress = getProgress(tasks);

              return (
                <div key={plan.id} className="planner-plan">

                  <div className="planner-plan-top">

                    <div>
                      <h4 className="planner-plan-date">
                        {formatDate(plan.plan_date)}
                      </h4>

                      <p className="planner-hours">
                        <Clock3 size={13} />
                        {plan.available_hours} available study hours
                      </p>
                    </div>

                    <span className="planner-progress-label">
                      {completedCount}/{tasks.length} completed · {progress}%
                    </span>

                  </div>

                  <div className="planner-progress-track">
                    <div
                      className="planner-progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  {tasks.length === 0 ? (

                    <p className="planner-hint">
                      This plan has no tasks.
                    </p>

                  ) : (

                    <div className="planner-task-list">

                      {tasks.map((task, index) => {

                        const taskId = task.id || task.task_id;

                        return (
                          <div
                            key={taskId || index}
                            className={`planner-task ${
                              task.completed ? "done" : ""
                            }`}
                          >

                            <button
                              type="button"
                              onClick={() =>
                                taskId && updateTask(
                                  taskId,
                                  !task.completed
                                )
                              }
                              disabled={!taskId}
                              title={
                                task.completed
                                  ? "Mark as incomplete"
                                  : "Mark as completed"
                              }
                              aria-label={
                                task.completed
                                  ? "Mark task incomplete"
                                  : "Mark task complete"
                              }
                              className="planner-task-check"
                            >
                              {task.completed
                                ? <CheckCircle2 size={21} />
                                : <Circle size={21} />
                              }
                            </button>

                            <div className="planner-task-content">

                              <p className="planner-task-title">
                                {task.title ||
                                  task.subject ||
                                  `Study task ${index + 1}`}
                              </p>

                              {task.description && (
                                <p className="planner-task-description">
                                  {task.description}
                                </p>
                              )}

                              {(task.start_time ||
                                task.end_time ||
                                task.duration_minutes) && (

                                <p className="planner-task-time">
                                  <Clock3 size={12} />

                                  {[
                                    task.start_time,
                                    task.end_time
                                  ].filter(Boolean).join(" – ")}

                                  {task.duration_minutes
                                    ? ` · ${task.duration_minutes} minutes`
                                    : ""
                                  }
                                </p>

                              )}

                            </div>

                          </div>
                        );

                      })}

                    </div>

                  )}

                </div>
              );

            })}

          </div>

        )}

      </section>

    </div>
  );
}

export default StudyPlanner;
