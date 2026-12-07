
import { useEffect, useState } from "react";
import axios from "axios";
import {
  LayoutDashboard,
  BookOpen,
  NotebookPen,
  Brain,
  UserRound,
  LogOut,
  Download,
  Trash2,
  Pencil,
  Save,
  X,
  FileText,
  ArrowLeft,
  ClipboardList,
  TrendingUp,
  Award,
  Target,
  History,
  Layers,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000";

function StudentDashboard({ user, onLogout }) {
  const [activePage, setActivePage] = useState("Dashboard");

  // Study Materials
  const [materials, setMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);

  // Notes
  const [notes, setNotes] = useState([]);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [notesLoading, setNotesLoading] = useState(false);

  // Quizzes
  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [quizAttempts, setQuizAttempts] = useState([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizSubmitting, setQuizSubmitting] = useState(false);

  // Student Progress
  const [progress, setProgress] = useState(null);
  const [progressLoading, setProgressLoading] = useState(false);

  // Flashcards
  const [flashcards, setFlashcards] = useState([]);
  const [flashcardsLoading, setFlashcardsLoading] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [currentFlashcardIndex, setCurrentFlashcardIndex] = useState(0);
  const [showFlashcardAnswer, setShowFlashcardAnswer] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = sessionStorage.getItem("access_token");

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`
    }
  };

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Study Materials", icon: BookOpen },
    { name: "My Notes", icon: NotebookPen },
    { name: "Quizzes", icon: Brain },
    { name: "Flashcards", icon: Layers },
    { name: "My Progress", icon: TrendingUp },
    { name: "My Profile", icon: UserRound }
  ];

  useEffect(() => {
    if (activePage === "Study Materials") {
      fetchMaterials();
    }

    if (activePage === "My Notes") {
      fetchNotes();
    }

    if (activePage === "Quizzes") {
      fetchQuizzes();
      fetchQuizAttempts();
    }

    if (activePage === "My Progress") {
      fetchStudentProgress();
    }

    if (activePage === "Flashcards") {
      fetchFlashcards();
    }
  }, [activePage]);

  // ---------------- STUDY MATERIALS ----------------

  const fetchMaterials = async () => {
    try {
      setMaterialsLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/api/materials`,
        authConfig
      );

      setMaterials(response.data.materials || []);
    } catch (err) {
      setError(
        err.response?.data?.msg ||
        err.response?.data?.message ||
        "Unable to load study materials."
      );
    } finally {
      setMaterialsLoading(false);
    }
  };

  const downloadMaterial = async (material) => {
    try {
      setError("");

      const response = await axios.get(
        `${API_URL}/api/materials/${material.id}/download`,
        {
          ...authConfig,
          responseType: "blob"
        }
      );

      const blobUrl = window.URL.createObjectURL(
        new Blob([response.data])
      );

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = material.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError("Unable to download this PDF.");
    }
  };

  // ---------------- MY NOTES ----------------

  const fetchNotes = async () => {
    try {
      setNotesLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/api/notes`,
        authConfig
      );

      setNotes(response.data.notes || []);
    } catch (err) {
      setError(
        err.response?.data?.msg ||
        err.response?.data?.message ||
        "Unable to load notes."
      );
    } finally {
      setNotesLoading(false);
    }
  };

  const saveNote = async (e) => {
    e.preventDefault();

    if (!noteTitle.trim() || !noteContent.trim()) {
      setError("Please enter both title and note content.");
      return;
    }

    const noteData = {
      title: noteTitle,
      content: noteContent
    };

    try {
      setError("");
      setMessage("");

      if (editingNoteId) {
        await axios.put(
          `${API_URL}/api/notes/${editingNoteId}`,
          noteData,
          authConfig
        );

        setMessage("Note updated successfully.");
      } else {
        await axios.post(
          `${API_URL}/api/notes`,
          noteData,
          authConfig
        );

        setMessage("Note created successfully.");
      }

      clearNoteForm();
      fetchNotes();
    } catch (err) {
      setError(
        err.response?.data?.msg ||
        err.response?.data?.message ||
        "Unable to save note."
      );
    }
  };

  const editNote = (note) => {
    setNoteTitle(note.title);
    setNoteContent(note.content);
    setEditingNoteId(note.id);
    setMessage("");
    setError("");
  };

  const deleteNote = async (id) => {
    if (!window.confirm("Are you sure you want to delete this note?")) {
      return;
    }

    try {
      setError("");

      await axios.delete(
        `${API_URL}/api/notes/${id}`,
        authConfig
      );

      setMessage("Note deleted successfully.");

      if (editingNoteId === id) {
        clearNoteForm();
      }

      fetchNotes();
    } catch (err) {
      setError("Unable to delete note.");
    }
  };

  const clearNoteForm = () => {
    setNoteTitle("");
    setNoteContent("");
    setEditingNoteId(null);
  };

  // ---------------- QUIZZES ----------------

  const fetchQuizzes = async () => {
    try {
      setQuizLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/api/quizzes`,
        authConfig
      );

      setQuizzes(response.data.quizzes || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load quizzes."
      );
    } finally {
      setQuizLoading(false);
    }
  };

  const fetchQuizAttempts = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/api/quiz-attempts`,
        authConfig
      );

      setQuizAttempts(response.data.attempts || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load quiz attempts."
      );
    }
  };

  const openQuiz = async (quizId) => {
    try {
      setError("");
      setMessage("");
      setQuizLoading(true);

      const response = await axios.get(
        `${API_URL}/api/quizzes/${quizId}`,
        authConfig
      );

      setSelectedQuiz(response.data.quiz);
      setSelectedAnswers({});
      setQuizResult(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to open this quiz."
      );
    } finally {
      setQuizLoading(false);
    }
  };

  const selectAnswer = (questionIndex, optionIndex) => {
    setSelectedAnswers((previous) => ({
      ...previous,
      [questionIndex]: optionIndex
    }));
  };

  const submitQuiz = async () => {
    if (!selectedQuiz) return;

    const answers = selectedQuiz.questions.map(
      (_, index) => selectedAnswers[index] ?? null
    );

    if (answers.some((answer) => answer === null)) {
      setError("Please answer all questions before submitting.");
      return;
    }

    try {
      setError("");
      setQuizSubmitting(true);

      const response = await axios.post(
        `${API_URL}/api/quizzes/${selectedQuiz.id}/submit`,
        { answers },
        authConfig
      );

      setQuizResult(response.data.result);
      setMessage("Quiz submitted successfully.");

      fetchQuizAttempts();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to submit quiz."
      );
    } finally {
      setQuizSubmitting(false);
    }
  };

  const backToQuizzes = () => {
    setSelectedQuiz(null);
    setSelectedAnswers({});
    setQuizResult(null);
    setMessage("");
    setError("");
  };

  // ---------------- STUDENT PROGRESS ----------------

  const fetchStudentProgress = async () => {
    try {
      setProgressLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/api/student/progress`,
        authConfig
      );

      setProgress(response.data.progress);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.msg ||
        "Unable to load student progress."
      );
    } finally {
      setProgressLoading(false);
    }
  };

  // ---------------- FLASHCARDS ----------------

  const fetchFlashcards = async () => {
    try {
      setFlashcardsLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/api/flashcards`,
        authConfig
      );

      setFlashcards(response.data.flashcards || []);
      setCurrentFlashcardIndex(0);
      setShowFlashcardAnswer(false);
      setSelectedSubject("All");
    } catch (err) {
      setError(
        err.response?.data?.msg ||
        err.response?.data?.message ||
        "Unable to load flashcards."
      );
    } finally {
      setFlashcardsLoading(false);
    }
  };

  const subjects = [
    "All",
    ...new Set(flashcards.map((card) => card.subject))
  ];

  const filteredFlashcards =
    selectedSubject === "All"
      ? flashcards
      : flashcards.filter(
          (card) => card.subject === selectedSubject
        );

  const currentFlashcard =
    filteredFlashcards[currentFlashcardIndex];

  const changeFlashcard = (direction) => {
    setCurrentFlashcardIndex((previous) => {
      const nextIndex = previous + direction;

      if (nextIndex < 0) {
        return filteredFlashcards.length - 1;
      }

      if (nextIndex >= filteredFlashcards.length) {
        return 0;
      }

      return nextIndex;
    });

    setShowFlashcardAnswer(false);
  };

  const changeSubject = (subject) => {
    setSelectedSubject(subject);
    setCurrentFlashcardIndex(0);
    setShowFlashcardAnswer(false);
  };

  // ---------------- PAGE CONTENT ----------------

  const renderContent = () => {
    switch (activePage) {
      case "Dashboard":
        return (
          <>
            <h2>Welcome, {user.name}!</h2>
            <p>Welcome to your personal learning space.</p>

            <div style={styles.statsGrid}>
              <div style={styles.statCard}>
                <BookOpen size={28} color="#2563eb" />
                <h3>Study Materials</h3>
                <p>Access study materials shared by your teachers.</p>
              </div>

              <div style={styles.statCard}>
                <NotebookPen size={28} color="#16a34a" />
                <h3>My Notes</h3>
                <p>Create and manage your personal notes.</p>
              </div>

              <div style={styles.statCard}>
                <Brain size={28} color="#9333ea" />
                <h3>Quizzes</h3>
                <p>Practice and test your knowledge.</p>
              </div>

              <div style={styles.statCard}>
                <Layers size={28} color="#0891b2" />
                <h3>Flashcards</h3>
                <p>Revise important topics using flashcards.</p>
              </div>

              <div style={styles.statCard}>
                <TrendingUp size={28} color="#d97706" />
                <h3>My Progress</h3>
                <p>Track your quiz performance and learning activity.</p>
              </div>
            </div>

            <div style={styles.welcomeCard}>
              <h3>Start Your Learning Journey</h3>
              <p>
                Manage your study materials, personal notes,
                quizzes, flashcards, and learning progress from one place.
              </p>
            </div>
          </>
        );

      case "Study Materials":
        return (
          <>
            <h2>Study Materials</h2>
            <p>View and download study materials shared by your teachers.</p>

            <div style={styles.formCard}>
              <BookOpen size={35} color="#2563eb" />
              <h3>Shared Study Materials</h3>
              <p>Access PDFs uploaded by your teachers.</p>

              <button
                type="button"
                style={styles.primaryButton}
                onClick={fetchMaterials}
                disabled={materialsLoading}
              >
                {materialsLoading ? "Refreshing..." : "Refresh Materials"}
              </button>
            </div>

            <h3 style={styles.sectionHeading}>
              Available Study Materials
            </h3>

            {materialsLoading ? (
              <p>Loading materials...</p>
            ) : materials.length === 0 ? (
              <p>No study materials are available yet.</p>
            ) : (
              materials.map((material) => (
                <div key={material.id} style={styles.itemCard}>
                  <div style={styles.itemInfo}>
                    <FileText size={30} color="#2563eb" />

                    <div>
                      <strong>{material.filename}</strong>
                      <small>
                        Uploaded: {material.uploaded_at}
                      </small>
                    </div>
                  </div>

                  <div style={styles.actionButtons}>
                    <button
                      style={styles.downloadButton}
                      onClick={() => downloadMaterial(material)}
                    >
                      <Download size={18} />
                      Download PDF
                    </button>
                  </div>
                </div>
              ))
            )}
          </>
        );

      case "My Notes":
        return (
          <>
            <h2>My Notes</h2>
            <p>Create, update, and manage your personal notes.</p>

            <div style={styles.formCard}>
              <h3>
                {editingNoteId ? "Edit Note" : "Create New Note"}
              </h3>

              <form onSubmit={saveNote}>
                <input
                  type="text"
                  placeholder="Enter note title"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  style={styles.textInput}
                />

                <textarea
                  placeholder="Write your notes here..."
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  rows={6}
                  style={styles.textArea}
                />

                <div style={styles.actionButtons}>
                  <button type="submit" style={styles.primaryButton}>
                    <Save size={18} />
                    {editingNoteId ? "Update Note" : "Save Note"}
                  </button>

                  {editingNoteId && (
                    <button
                      type="button"
                      style={styles.cancelButton}
                      onClick={clearNoteForm}
                    >
                      <X size={18} />
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <h3 style={styles.sectionHeading}>My Saved Notes</h3>

            {notesLoading ? (
              <p>Loading notes...</p>
            ) : notes.length === 0 ? (
              <p>No notes created yet.</p>
            ) : (
              notes.map((note) => (
                <div key={note.id} style={styles.noteCard}>
                  <div>
                    <h3>{note.title}</h3>
                    <p style={styles.noteContent}>{note.content}</p>

                    <small>
                      Created: {note.created_at}
                    </small>
                  </div>

                  <div style={styles.actionButtons}>
                    <button
                      style={styles.editButton}
                      onClick={() => editNote(note)}
                    >
                      <Pencil size={17} />
                      Edit
                    </button>

                    <button
                      style={styles.deleteButton}
                      onClick={() => deleteNote(note.id)}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </>
        );

      // ---------------- QUIZ PAGE ----------------

      case "Quizzes":
        return (
          <>
            {selectedQuiz ? (
              <>
                <button
                  style={styles.backButton}
                  onClick={backToQuizzes}
                >
                  <ArrowLeft size={18} />
                  Back to Quizzes
                </button>

                <h2>{selectedQuiz.title}</h2>
                <p>{selectedQuiz.description}</p>

                {quizResult ? (
                  <div style={styles.resultCard}>
                    <Brain size={40} color="#2563eb" />

                    <h2>Quiz Completed!</h2>

                    <h1 style={styles.scoreText}>
                      {quizResult.score} / {quizResult.total_questions}
                    </h1>

                    <h3>
                      Percentage: {quizResult.percentage}%
                    </h3>

                    <h3>Answer Review</h3>

                    {quizResult.answers.map((answer, index) => (
                      <div key={index} style={styles.reviewCard}>
                        <strong>
                          {index + 1}. {answer.question}
                        </strong>

                        <p>
                          Your answer:{" "}
                          {selectedQuiz.questions[index]?.options[
                            answer.selected_answer
                          ] ?? "Not answered"}
                        </p>

                        <p>
                          Correct answer:{" "}
                          {selectedQuiz.questions[index]?.options[
                            answer.correct_answer
                          ]}
                        </p>

                        <strong
                          style={{
                            color: answer.is_correct
                              ? "#15803d"
                              : "#dc2626"
                          }}
                        >
                          {answer.is_correct ? "Correct" : "Incorrect"}
                        </strong>
                      </div>
                    ))}

                    <button
                      style={styles.primaryButton}
                      onClick={backToQuizzes}
                    >
                      Back to All Quizzes
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={styles.quizInfo}>
                      Total Questions: {selectedQuiz.questions.length}
                    </div>

                    {selectedQuiz.questions.map((question, index) => (
                      <div key={index} style={styles.questionCard}>
                        <h3>
                          Q{index + 1}. {question.question}
                        </h3>

                        {question.options.map((option, optionIndex) => (
                          <label
                            key={optionIndex}
                            style={{
                              ...styles.optionLabel,
                              ...(selectedAnswers[index] === optionIndex
                                ? styles.selectedOption
                                : {})
                            }}
                          >
                            <input
                              type="radio"
                              name={`question-${index}`}
                              checked={
                                selectedAnswers[index] === optionIndex
                              }
                              onChange={() =>
                                selectAnswer(index, optionIndex)
                              }
                            />

                            <span>{option}</span>
                          </label>
                        ))}
                      </div>
                    ))}

                    <button
                      style={styles.primaryButton}
                      onClick={submitQuiz}
                      disabled={quizSubmitting}
                    >
                      {quizSubmitting ? "Submitting..." : "Submit Quiz"}
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <h2>Available Quizzes</h2>
                <p>Select a quiz to test your knowledge.</p>

                {quizLoading ? (
                  <p>Loading quizzes...</p>
                ) : quizzes.length === 0 ? (
                  <p>No quizzes are available yet.</p>
                ) : (
                  quizzes.map((quiz) => (
                    <div key={quiz.id} style={styles.quizCard}>
                      <div>
                        <h3>{quiz.title}</h3>
                        <p>{quiz.description}</p>
                        <small>
                          Questions: {quiz.question_count}
                        </small>
                      </div>

                      <button
                        style={styles.primaryButton}
                        onClick={() => openQuiz(quiz.id)}
                      >
                        Start Quiz
                      </button>
                    </div>
                  ))
                )}

                <h3 style={styles.sectionHeading}>
                  <ClipboardList
                    size={20}
                    style={{ verticalAlign: "middle" }}
                  />{" "}
                  My Quiz Attempts
                </h3>

                {quizAttempts.length === 0 ? (
                  <p>You have not attempted any quizzes yet.</p>
                ) : (
                  quizAttempts.map((attempt) => (
                    <div key={attempt.id} style={styles.attemptCard}>
                      <div>
                        <strong>{attempt.quiz_title}</strong>
                        <p>
                          Score: {attempt.score}/{attempt.total_questions}
                        </p>
                        <small>
                          Attempted: {attempt.attempted_at}
                        </small>
                      </div>

                      <strong style={styles.percentage}>
                        {attempt.percentage}%
                      </strong>
                    </div>
                  ))
                )}
              </>
            )}
          </>
        );

      // ---------------- FLASHCARDS PAGE ----------------

      case "Flashcards":
        return (
          <>
            <h2>Flashcards</h2>
            <p>
              Revise important concepts using flashcards shared by your teachers.
            </p>

            <div style={styles.formCard}>
              <div style={styles.flashcardTop}>
                <div>
                  <Layers size={35} color="#0891b2" />
                  <h3>Study Flashcards</h3>
                  <p>Choose a subject and test your memory.</p>
                </div>

                <button
                  style={styles.primaryButton}
                  onClick={fetchFlashcards}
                  disabled={flashcardsLoading}
                >
                  {flashcardsLoading ? "Refreshing..." : "Refresh"}
                </button>
              </div>

              {flashcardsLoading ? (
                <p>Loading flashcards...</p>
              ) : flashcards.length === 0 ? (
                <p>No flashcards are available yet. Your teachers can add them.</p>
              ) : (
                <>
                  <label style={styles.flashcardLabel}>
                    Select Subject
                  </label>

                  <select
                    value={selectedSubject}
                    onChange={(e) => changeSubject(e.target.value)}
                    style={styles.textInput}
                  >
                    {subjects.map((subject) => (
                      <option key={subject} value={subject}>
                        {subject}
                      </option>
                    ))}
                  </select>

                  {filteredFlashcards.length === 0 ? (
                    <p>No flashcards found for this subject.</p>
                  ) : (
                    <>
                      <div style={styles.flashcardCounter}>
                        Card {currentFlashcardIndex + 1} of{" "}
                        {filteredFlashcards.length}
                      </div>

                      <div style={styles.flashcardStudyCard}>
                        <span style={styles.subjectBadge}>
                          {currentFlashcard.subject}
                        </span>

                        <h3>Question</h3>
                        <p style={styles.flashcardQuestion}>
                          {currentFlashcard.question}
                        </p>

                        {showFlashcardAnswer ? (
                          <div style={styles.flashcardAnswer}>
                            <h3>Answer</h3>
                            <p>{currentFlashcard.answer}</p>
                          </div>
                        ) : (
                          <p style={styles.answerHint}>
                            Think about the answer before revealing it.
                          </p>
                        )}

                        <button
                          style={styles.primaryButton}
                          onClick={() =>
                            setShowFlashcardAnswer((previous) => !previous)
                          }
                        >
                          {showFlashcardAnswer ? (
                            <>
                              <EyeOff size={18} />
                              Hide Answer
                            </>
                          ) : (
                            <>
                              <Eye size={18} />
                              Show Answer
                            </>
                          )}
                        </button>
                      </div>

                      <div style={styles.flashcardNavigation}>
                        <button
                          style={styles.cancelButton}
                          onClick={() => changeFlashcard(-1)}
                        >
                          <ChevronLeft size={18} />
                          Previous
                        </button>

                        <button
                          style={styles.primaryButton}
                          onClick={() => changeFlashcard(1)}
                        >
                          Next
                          <ChevronRight size={18} />
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </>
        );

      // ---------------- STUDENT PROGRESS PAGE ----------------

      case "My Progress":
        return (
          <>
            <h2>My Learning Progress</h2>
            <p>Track your quiz performance and learning activity.</p>

            {progressLoading ? (
              <p>Loading your progress...</p>
            ) : progress ? (
              <>
                <div style={styles.statsGrid}>
                  <div style={styles.progressCard}>
                    <ClipboardList size={28} color="#2563eb" />
                    <h3>Total Attempts</h3>
                    <h2>{progress.total_attempts}</h2>
                  </div>

                  <div style={styles.progressCard}>
                    <BookOpen size={28} color="#16a34a" />
                    <h3>Unique Quizzes</h3>
                    <h2>{progress.unique_quizzes_attempted}</h2>
                  </div>

                  <div style={styles.progressCard}>
                    <Target size={28} color="#9333ea" />
                    <h3>Average Score</h3>
                    <h2>{progress.average_score}%</h2>
                  </div>

                  <div style={styles.progressCard}>
                    <Award size={28} color="#d97706" />
                    <h3>Best Score</h3>
                    <h2>{progress.best_score}%</h2>
                  </div>
                </div>

                <div style={styles.progressSection}>
                  <h3 style={styles.progressHeading}>
                    <History size={20} />
                    Recent Quiz Activity
                  </h3>

                  {progress.recent_activity.length === 0 ? (
                    <p>No quiz activity yet.</p>
                  ) : (
                    progress.recent_activity.map((item) => (
                      <div
                        key={item.attempt_id}
                        style={styles.progressItem}
                      >
                        <div>
                          <strong>{item.quiz_title}</strong>
                          <p>
                            Score: {item.score}/{item.total_questions}
                          </p>
                          <small>
                            {new Date(item.attempted_at).toLocaleString()}
                          </small>
                        </div>

                        <strong style={styles.percentage}>
                          {item.percentage}%
                        </strong>
                      </div>
                    ))
                  )}
                </div>

                <div style={styles.progressSection}>
                  <h3>Progress History</h3>

                  {progress.progress_history.length === 0 ? (
                    <p>No progress history available.</p>
                  ) : (
                    progress.progress_history.map((item) => (
                      <div
                        key={item.attempt_id}
                        style={styles.historyItem}
                      >
                        <div style={styles.historyHeader}>
                          <strong>{item.quiz_title}</strong>
                          <strong>{item.percentage}%</strong>
                        </div>

                        <div style={styles.progressBarBackground}>
                          <div
                            style={{
                              ...styles.progressBarFill,
                              width: `${Math.min(
                                100,
                                Math.max(0, item.percentage)
                              )}%`
                            }}
                          />
                        </div>

                        <small>
                          Score: {item.score}/{item.total_questions} |
                          {" "}
                          {new Date(item.attempted_at).toLocaleDateString()}
                        </small>
                      </div>
                    ))
                  )}
                </div>

                <button
                  style={styles.primaryButton}
                  onClick={fetchStudentProgress}
                  disabled={progressLoading}
                >
                  Refresh Progress
                </button>
              </>
            ) : (
              <div style={styles.progressSection}>
                <p>Progress information is not available yet.</p>

                <button
                  style={styles.primaryButton}
                  onClick={fetchStudentProgress}
                >
                  Load Progress
                </button>
              </div>
            )}
          </>
        );

      case "My Profile":
        return (
          <>
            <h2>My Profile</h2>

            <div style={styles.profileCard}>
              <p><strong>Name:</strong> {user.name}</p>
              <p><strong>Email:</strong> {user.email}</p>
              <p><strong>Role:</strong> {user.role}</p>
            </div>
          </>
        );

      default:
        return <h2>Welcome to your dashboard</h2>;
    }
  };

  // ---------------- MAIN LAYOUT ----------------

  return (
    <div style={styles.container}>
      <aside style={styles.sidebar}>
        <h2 style={styles.logo}>Study Assistant</h2>

        <p style={styles.menuLabel}>MENU</p>

        <nav>
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                onClick={() => {
                  setActivePage(item.name);
                  setMessage("");
                  setError("");
                  setSelectedQuiz(null);
                  setQuizResult(null);
                }}
                style={{
                  ...styles.menuItem,
                  ...(activePage === item.name
                    ? styles.activeMenuItem
                    : {})
                }}
              >
                <Icon size={20} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <button onClick={onLogout} style={styles.logoutButton}>
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </aside>

      <main style={styles.main}>
        <header style={styles.header}>
          <h3>{activePage}</h3>
          <span style={styles.userName}>{user.name}</span>
        </header>

        <section style={styles.content}>
          {message && (
            <p style={styles.successMessage}>{message}</p>
          )}

          {error && (
            <p style={styles.errorMessage}>{error}</p>
          )}

          {renderContent()}
        </section>
      </main>
    </div>
  );
}

// ---------------- STYLES ----------------

const styles = {
  container: {
    display: "flex",
    minHeight: "100vh",
    background: "#f1f5f9",
    fontFamily: "Arial, sans-serif",
    color: "#1e293b"
  },

  sidebar: {
    width: "250px",
    background: "#ffffff",
    padding: "25px 15px",
    display: "flex",
    flexDirection: "column",
    borderRight: "1px solid #e2e8f0",
    flexShrink: 0
  },

  logo: {
    color: "#2563eb",
    fontSize: "21px",
    margin: "0 10px 35px"
  },

  menuLabel: {
    color: "#94a3b8",
    fontSize: "12px",
    fontWeight: "bold",
    paddingLeft: "12px"
  },

  menuItem: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    width: "100%",
    padding: "13px 12px",
    marginBottom: "8px",
    border: "none",
    borderRadius: "8px",
    background: "transparent",
    color: "#64748b",
    fontSize: "14px",
    textAlign: "left",
    cursor: "pointer"
  },

  activeMenuItem: {
    background: "#eff6ff",
    color: "#2563eb",
    fontWeight: "bold"
  },

  logoutButton: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "13px 12px",
    marginTop: "auto",
    border: "none",
    background: "#fff1f2",
    color: "#e11d48",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "14px"
  },

  main: {
    flex: 1,
    minWidth: 0
  },

  header: {
    minHeight: "75px",
    background: "#ffffff",
    borderBottom: "1px solid #e2e8f0",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "15px 30px"
  },

  userName: {
    color: "#64748b",
    fontSize: "14px"
  },

  content: {
    padding: "35px"
  },

  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "20px",
    marginTop: "30px"
  },

  statCard: {
    background: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
  },

  welcomeCard: {
    background: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    marginTop: "25px"
  },

  formCard: {
    background: "#ffffff",
    padding: "30px",
    borderRadius: "12px",
    marginTop: "25px",
    marginBottom: "30px"
  },

  textInput: {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    padding: "13px",
    margin: "15px 0",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "15px"
  },

  textArea: {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    padding: "13px",
    margin: "15px 0",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "15px",
    fontFamily: "Arial, sans-serif",
    resize: "vertical"
  },

  primaryButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    padding: "13px 20px",
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "14px"
  },

  cancelButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    padding: "13px 18px",
    background: "#e2e8f0",
    color: "#334155",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  },

  sectionHeading: {
    marginTop: "35px",
    marginBottom: "20px"
  },

  itemCard: {
    background: "#ffffff",
    padding: "20px 25px",
    borderRadius: "12px",
    marginBottom: "15px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px",
    flexWrap: "wrap"
  },

  itemInfo: {
    display: "flex",
    alignItems: "center",
    gap: "18px"
  },

  noteCard: {
    background: "#ffffff",
    padding: "22px",
    borderRadius: "12px",
    marginBottom: "15px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "20px",
    flexWrap: "wrap"
  },

  noteContent: {
    whiteSpace: "pre-wrap",
    lineHeight: "1.6"
  },

  actionButtons: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap"
  },

  downloadButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    padding: "10px 15px",
    background: "#eff6ff",
    color: "#2563eb",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  },

  editButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    padding: "10px 15px",
    background: "#eff6ff",
    color: "#2563eb",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  },

  deleteButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "10px",
    background: "#fff1f2",
    color: "#e11d48",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  },

  profileCard: {
    background: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    marginTop: "20px"
  },

  // Quiz styles

  quizCard: {
    background: "#ffffff",
    padding: "22px",
    borderRadius: "12px",
    marginBottom: "15px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "20px",
    flexWrap: "wrap"
  },

  quizInfo: {
    background: "#eff6ff",
    color: "#2563eb",
    padding: "12px",
    borderRadius: "8px",
    margin: "20px 0"
  },

  questionCard: {
    background: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    marginBottom: "20px"
  },

  optionLabel: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "13px",
    marginTop: "10px",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    cursor: "pointer"
  },

  selectedOption: {
    background: "#eff6ff",
    border: "1px solid #2563eb"
  },

  backButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    padding: "10px 15px",
    marginBottom: "20px",
    background: "#e2e8f0",
    color: "#334155",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  },

  resultCard: {
    background: "#ffffff",
    padding: "30px",
    borderRadius: "12px",
    marginTop: "25px"
  },

  scoreText: {
    color: "#2563eb",
    fontSize: "40px"
  },

  reviewCard: {
    background: "#f8fafc",
    padding: "18px",
    borderRadius: "8px",
    marginBottom: "15px"
  },

  attemptCard: {
    background: "#ffffff",
    padding: "20px",
    borderRadius: "12px",
    marginBottom: "15px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px",
    flexWrap: "wrap"
  },

  percentage: {
    color: "#15803d",
    fontSize: "20px"
  },

  // Student Progress styles

  progressCard: {
    background: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
  },

  progressSection: {
    background: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    marginTop: "30px",
    marginBottom: "25px"
  },

  progressHeading: {
    display: "flex",
    alignItems: "center",
    gap: "10px"
  },

  progressItem: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px",
    padding: "18px 0",
    borderBottom: "1px solid #e2e8f0"
  },

  historyItem: {
    marginTop: "22px",
    marginBottom: "25px"
  },

  historyHeader: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "10px"
  },

  progressBarBackground: {
    width: "100%",
    height: "10px",
    background: "#e2e8f0",
    borderRadius: "10px",
    overflow: "hidden",
    marginBottom: "8px"
  },

  progressBarFill: {
    height: "100%",
    background: "#2563eb",
    borderRadius: "10px",
    transition: "width 0.3s ease"
  },

  // Flashcard styles

  flashcardTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px",
    flexWrap: "wrap"
  },

  flashcardLabel: {
    display: "block",
    fontWeight: "bold",
    marginTop: "25px"
  },

  flashcardCounter: {
    textAlign: "center",
    color: "#64748b",
    margin: "25px 0 15px"
  },

  flashcardStudyCard: {
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "14px",
    padding: "30px",
    textAlign: "center",
    marginTop: "15px"
  },

  subjectBadge: {
    display: "inline-block",
    background: "#cffafe",
    color: "#0e7490",
    padding: "7px 14px",
    borderRadius: "20px",
    fontSize: "13px",
    fontWeight: "bold"
  },

  flashcardQuestion: {
    fontSize: "20px",
    lineHeight: "1.6",
    margin: "25px 0"
  },

  flashcardAnswer: {
    background: "#ecfdf5",
    border: "1px solid #bbf7d0",
    borderRadius: "10px",
    padding: "20px",
    margin: "20px 0",
    lineHeight: "1.7",
    textAlign: "left"
  },

  answerHint: {
    color: "#64748b",
    margin: "25px 0"
  },

  flashcardNavigation: {
    display: "flex",
    justifyContent: "space-between",
    gap: "15px",
    marginTop: "20px"
  },

  successMessage: {
    color: "#15803d",
    marginBottom: "20px"
  },

  errorMessage: {
    color: "#dc2626",
    marginBottom: "20px"
  }
};

export default StudentDashboard;
