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
      setSubjects(Array.isArray(subjectData) ? subjectData : subjectData.subjects || subjectData.data?.subjects || []);
      setPlans(Array.isArray(planData) ? planData : planData.plans || planData.data?.plans || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load study planner data.");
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
      await axios.post(`${API_URL}/api/planner/subjects`, { name: subjectName.trim(), exam_date: examDate }, { headers });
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
      await axios.delete(`${API_URL}/api/planner/subjects/${subjectId}`, { headers });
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
      await axios.post(`${API_URL}/api/planner/generate`, {
        available_hours: Number(availableHours),
        plan_date: planDate,
      }, { headers });
      setMessage("Your study plan has been generated.");
      await loadPlannerData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not generate the study plan.");
    } finally {
      setGenerating(false);
    }
  };

  const updateTask = async (taskId, completed) => {
    setError("");
    try {
      await axios.patch(`${API_URL}/api/planner/tasks/${taskId}`, { completed }, { headers });
      await loadPlannerData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update task status.");
    }
  };

  const getPlanTasks = (plan) => {
    if (Array.isArray(plan.tasks)) return plan.tasks;
    if (typeof plan.tasks === "string") {
      try { return JSON.parse(plan.tasks); } catch { return []; }
    }
    return [];
  };

  const formatDate = (value) => {
    if (!value) return "Date not available";
    const datePart = String(value).slice(0, 10);
    const parsed = new Date(`${datePart}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? datePart : parsed.toLocaleDateString(undefined, {
      day: "numeric", month: "short", year: "numeric"
    });
  };

  const getProgress = (tasks) => tasks.length
    ? Math.round((tasks.filter((task) => task.completed).length / tasks.length) * 100)
    : 0;

  return (
    <div className="planner-page">
      <style>{`
        .planner-page{color:#1e293b;width:100%;max-width:1400px;margin:0 auto}
        .planner-page *{box-sizing:border-box}
        .planner-heading{margin-bottom:24px}
        .planner-eyebrow{display:inline-flex;align-items:center;gap:7px;color:#2563eb;background:#eff6ff;border:1px solid #dbeafe;border-radius:999px;padding:6px 11px;font-size:12px;font-weight:700;margin-bottom:12px}
        .planner-title{font-size:26px;line-height:1.25;font-weight:750;letter-spacing:-.5px;color:#172554;margin:0}
        .planner-subtitle{color:#64748b;font-size:14px;margin:8px 0 0;line-height:1.6}
        .planner-alert{display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border-radius:12px;font-size:13px;margin:0 0 16px}
        .planner-error{color:#b91c1c;background:#fef2f2;border:1px solid #fecaca}
        .planner-success{color:#047857;background:#ecfdf5;border:1px solid #a7f3d0}
        .planner-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:start}
        .planner-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:22px;box-shadow:0 3px 12px rgba(15,23,42,.035);min-width:0}
        .planner-card-head{display:flex;align-items:center;gap:11px;margin:0 0 19px}
        .planner-icon{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;color:#2563eb;background:#eff6ff;flex:0 0 auto}
        .planner-icon.purple{color:#7c3aed;background:#f5f3ff}
        .planner-card-title{font-size:16px;font-weight:700;color:#1e293b;margin:0}
        .planner-card-caption{font-size:12px;color:#94a3b8;margin:3px 0 0}
        .planner-form{display:flex;flex-direction:column;gap:14px}
        .planner-field label{display:block;font-size:13px;font-weight:650;color:#475569;margin:0 0 7px}
        .planner-field input{display:block;width:100%;height:43px;border:1px solid #cbd5e1;border-radius:9px;background:#fff;color:#0f172a;padding:0 12px;font:inherit;font-size:14px;outline:none;transition:border-color .15s,box-shadow .15s}
        .planner-field input:focus{border-color:#3b82f6;box-shadow:0 0 0 3px rgba(59,130,246,.13)}
        .planner-button{display:inline-flex;justify-content:center;align-items:center;gap:8px;min-height:41px;border:0;border-radius:9px;padding:0 15px;color:#fff;background:#2563eb;font-size:13px;font-weight:650;cursor:pointer;transition:background .15s,transform .15s}
        .planner-button:hover:not(:disabled){background:#1d4ed8;transform:translateY(-1px)}
        .planner-button:disabled{opacity:.55;cursor:not-allowed}
        .planner-button.purple-button{background:#7c3aed}
        .planner-button.purple-button:hover:not(:disabled){background:#6d28d9}
        .planner-hint{color:#64748b;font-size:12px;line-height:1.6;margin:0}
        .planner-divider{height:1px;background:#f1f5f9;margin:21px 0 17px}
        .planner-subjects-title{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px;font-weight:700;margin:0 0 12px;color:#334155}
        .planner-count{color:#2563eb;background:#eff6ff;padding:3px 8px;border-radius:999px;font-size:11px}
        .planner-subject-list{display:flex;flex-direction:column;gap:9px}
        .planner-subject{display:flex;justify-content:space-between;align-items:center;gap:12px;border:1px solid #eef2f7;border-radius:11px;padding:12px;background:#f8fafc}
        .planner-subject-name{font-size:13px;font-weight:650;color:#334155;margin:0 0 5px}
        .planner-subject-date{display:flex;align-items:center;gap:5px;color:#64748b;font-size:11px;margin:0}
        .planner-icon-button{display:grid;place-items:center;width:34px;height:34px;flex:0 0 auto;border:0;border-radius:8px;color:#dc2626;background:#fff1f2;cursor:pointer}
        .planner-icon-button:hover{background:#ffe4e6}
        .planner-empty{color:#94a3b8;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;padding:18px;text-align:center;font-size:13px}
        .planner-plans{margin-top:20px}
        .planner-plans-head{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:18px}
        .planner-plans-title{font-size:17px;font-weight:750;margin:0;color:#1e293b}
        .planner-plans-caption{font-size:12px;color:#94a3b8;margin:5px 0 0}
        .planner-refresh{display:grid;place-items:center;width:38px;height:38px;border:1px solid #e2e8f0;border-radius:9px;color:#64748b;background:#fff;cursor:pointer}
        .planner-refresh:hover{background:#f8fafc;color:#2563eb}
        .planner-plan{border:1px solid #e2e8f0;border-radius:13px;padding:17px;background:#fff}
        .planner-plan+.planner-plan{margin-top:14px}
        .planner-plan-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px}
        .planner-plan-date{font-size:14px;font-weight:750;color:#1e293b;margin:0 0 6px}
        .planner-hours{display:flex;align-items:center;gap:5px;color:#64748b;font-size:11px;margin:0}
        .planner-progress-label{color:#2563eb;background:#eff6ff;border-radius:999px;padding:6px 10px;font-size:11px;font-weight:700;white-space:nowrap}
        .planner-progress-track{height:6px;background:#e2e8f0;border-radius:99px;overflow:hidden;margin:0 0 15px}
        .planner-progress-fill{height:100%;background:linear-gradient(90deg,#3b82f6,#8b5cf6);border-radius:99px;transition:width .2s}
        .planner-task-list{display:flex;flex-direction:column;gap:9px}
        .planner-task{display:flex;align-items:flex-start;gap:12px;padding:13px;border:1px solid #eef2f7;border-radius:11px;background:#f8fafc}
        .planner-task.done{background:#f0fdf4;border-color:#bbf7d0}
        .planner-task-check{display:grid;place-items:center;flex:0 0 auto;border:0;padding:0;margin-top:1px;color:#94a3b8;background:transparent;cursor:pointer}
        .planner-task-check:disabled{cursor:not-allowed;opacity:.5}
        .planner-task.done .planner-task-check{color:#16a34a}
        .planner-task-content{flex:1;min-width:0}
        .planner-task-title{color:#334155;font-size:13px;font-weight:700;margin:0}
        .planner-task.done .planner-task-title{color:#15803d;text-decoration:line-through}
        .planner-task-description{color:#64748b;font-size:12px;line-height:1.55;margin:5px 0 0}
        .planner-task-time{display:flex;align-items:center;gap:5px;color:#64748b;font-size:11px;margin:8px 0 0}
        .planner-loading{display:flex;align-items:center;justify-content:center;gap:9px;padding:25px;color:#64748b;font-size:13px}
        @media(max-width:850px){.planner-grid{grid-template-columns:1fr}}
        @media(max-width:560px){.planner-card{padding:16px}.planner-title{font-size:22px}.planner-plan{padding:13px}.planner-plan-top{flex-direction:column}}
      `}</style>

      <header className="planner-heading">
        <div className="planner-eyebrow"><GraduationCap size={14} /> PERSONAL STUDY WORKSPACE</div>
        <h2 className="planner-title">AI Study Planner</h2>
        <p className="planner-subtitle">Organize your subjects, prepare for upcoming exams, and build a daily study timetable.</p>
      </header>

      {error && <div className="planner-alert planner-error"><AlertCircle size={18} /><span>{error}</span></div>}
      {message && <div className="planner-alert planner-success"><CheckCircle2 size={18} /><span>{message}</span></div>}

      <div className="planner-grid">
        <section className="planner-card">
          <div className="planner-card-head">
            <div className="planner-icon"><BookOpen size={20} /></div>
            <div><h3 className="planner-card-title">Your subjects</h3><p className="planner-card-caption">Add subjects and their exam dates</p></div>
          </div>
          <form onSubmit={addSubject} className="planner-form">
            <div className="planner-field">
              <label htmlFor="planner-subject">Subject name</label>
              <input id="planner-subject" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} placeholder="e.g. Python Programming" maxLength={100} required />
            </div>
            <div className="planner-field">
              <label htmlFor="planner-exam-date">Exam date</label>
              <input id="planner-exam-date" type="date" value={examDate} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setExamDate(e.target.value)} required />
            </div>
            <div><button type="submit" className="planner-button" disabled={addingSubject}>{addingSubject ? <RefreshCw size={16} className="animate-spin" /> : <Plus size={17} />}{addingSubject ? "Adding..." : "Add subject"}</button></div>
          </form>
          <div className="planner-divider" />
          <div className="planner-subjects-title"><span>My subjects</span><span className="planner-count">{subjects.length} added</span></div>
          {subjects.length === 0 ? <div className="planner-empty">No subjects added yet. Add your first subject above.</div> : (
            <div className="planner-subject-list">
              {subjects.map((subject) => (
                <div key={subject.id} className="planner-subject">
                  <div><p className="planner-subject-name">{subject.name}</p><p className="planner-subject-date"><CalendarDays size={13} /> Exam: {formatDate(subject.exam_date)}</p></div>
                  <button type="button" onClick={() => deleteSubject(subject.id)} title="Delete subject" aria-label={`Delete ${subject.name}`} className="planner-icon-button"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="planner-card">
          <div className="planner-card-head">
            <div className="planner-icon purple"><Sparkles size={20} /></div>
            <div><h3 className="planner-card-title">Generate your timetable</h3><p className="planner-card-caption">Create a plan around your available time</p></div>
          </div>
          <form onSubmit={generatePlan} className="planner-form">
            <div className="planner-field">
              <label htmlFor="planner-plan-date">Plan date</label>
              <input id="planner-plan-date" type="date" value={planDate} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setPlanDate(e.target.value)} required />
            </div>
            <div className="planner-field">
              <label htmlFor="planner-hours">Daily available study hours</label>
              <input id="planner-hours" type="number" min="0.5" max="16" step="0.5" value={availableHours} onChange={(e) => setAvailableHours(e.target.value)} required />
            </div>
            <p className="planner-hint">Your subjects and exam dates help the planner prioritize what you should study.</p>
            <div><button type="submit" disabled={generating || subjects.length === 0} className="planner-button purple-button">{generating ? <RefreshCw size={16} className="animate-spin" /> : <Sparkles size={16} />}{generating ? "Generating your plan..." : "Generate study plan"}</button></div>
            {subjects.length === 0 && <p className="planner-hint">Add at least one subject to enable plan generation.</p>}
          </form>
        </section>
      </div>

      <section className="planner-card planner-plans">
        <div className="planner-plans-head">
          <div className="planner-card-head" style={{ marginBottom: 0 }}>
            <div className="planner-icon"><ListChecks size={20} /></div>
            <div><h3 className="planner-plans-title">My study plans</h3><p className="planner-plans-caption">Track your daily study sessions and progress</p></div>
          </div>
          <button onClick={loadPlannerData} type="button" className="planner-refresh" title="Refresh plans" aria-label="Refresh plans" disabled={loading}><RefreshCw size={17} className={loading ? "animate-spin" : ""} /></button>
        </div>

        {loading ? <div className="planner-loading"><RefreshCw size={17} className="animate-spin" /> Loading your plans...</div> : plans.length === 0 ? (
          <div className="planner-empty"><Target size={22} style={{ margin: "0 auto 8px", color: "#94a3b8" }} />No study plans yet. Generate your first timetable above.</div>
        ) : (
          <div>
            {plans.map((plan) => {
              const tasks = getPlanTasks(plan);
              const completedCount = tasks.filter((task) => task.completed).length;
              const progress = getProgress(tasks);
              return (
                <div key={plan.id} className="planner-plan">
                  <div className="planner-plan-top">
                    <div><h4 className="planner-plan-date">{formatDate(plan.plan_date)}</h4><p className="planner-hours"><Clock3 size={13} /> {plan.available_hours} available study hours</p></div>
                    <span className="planner-progress-label">{completedCount}/{tasks.length} completed · {progress}%</span>
                  </div>
                  <div className="planner-progress-track"><div className="planner-progress-fill" style={{ width: `${progress}%` }} /></div>
                  {tasks.length === 0 ? <p className="planner-hint">This plan has no tasks.</p> : (
                    <div className="planner-task-list">
                      {tasks.map((task, index) => {
                        const taskId = task.id || task.task_id;
                        return (
                          <div key={taskId || index} className={`planner-task ${task.completed ? "done" : ""}`}>
                            <button type="button" onClick={() => taskId && updateTask(taskId, !task.completed)} disabled={!taskId} title={task.completed ? "Mark as incomplete" : "Mark as completed"} aria-label={task.completed ? "Mark task incomplete" : "Mark task complete"} className="planner-task-check">
                              {task.completed ? <CheckCircle2 size={21} /> : <Circle size={21} />}
                            </button>
                            <div className="planner-task-content">
                              <p className="planner-task-title">{task.title || task.subject || `Study task ${index + 1}`}</p>
                              {task.description && <p className="planner-task-description">{task.description}</p>}
                              {(task.start_time || task.end_time || task.duration_minutes) && <p className="planner-task-time"><Clock3 size={12} />{[task.start_time, task.end_time].filter(Boolean).join(" – ")}{task.duration_minutes ? ` · ${task.duration_minutes} minutes` : ""}</p>}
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
