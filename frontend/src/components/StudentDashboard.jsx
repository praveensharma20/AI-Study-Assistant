import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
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
  ChevronRight,
  MessageCircle,
  Send,
  Sparkles,
  CalendarDays
} from "lucide-react";
import StudyPlanner from "./StudyPlanner";

const API_URL = "http://127.0.0.1:5000";

function StudentDashboard({ user, onLogout }) {
  const [activePage, setActivePage] = useState("Dashboard");

  // Study Materials
  const [materials, setMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);

  // AI PDF Summarizer
  const [selectedMaterialId, setSelectedMaterialId] = useState("");
  const [pdfSummary, setPdfSummary] = useState("");
  const [summaryMaterial, setSummaryMaterial] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Notes
  const [notes, setNotes] = useState([]);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [notesLoading, setNotesLoading] = useState(false);

  // AI Notes Summarizer
  const [selectedNoteId, setSelectedNoteId] = useState("");
  const [noteSummary, setNoteSummary] = useState("");
  const [summaryNote, setSummaryNote] = useState(null);
  const [noteSummaryLoading, setNoteSummaryLoading] = useState(false);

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

    // AI Study Recommendations
  const [studyRecommendations, setStudyRecommendations] = useState(null);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);
  const [recommendationsError, setRecommendationsError] = useState("");

  // Flashcards
  const [flashcards, setFlashcards] = useState([]);
  const [flashcardsLoading, setFlashcardsLoading] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [currentFlashcardIndex, setCurrentFlashcardIndex] = useState(0);
  const [showFlashcardAnswer, setShowFlashcardAnswer] = useState(false);

  // AI Doubt Solver
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiMessages, setAiMessages] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);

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
    { name: "AI Doubt Solver", icon: MessageCircle },
    { name: "AI PDF Summarizer", icon: FileText },
    { name: "AI Notes Summarizer", icon: NotebookPen },
    { name: "AI Study Planner", icon: CalendarDays },
    { name: "Quizzes", icon: Brain },
    { name: "Flashcards", icon: Layers },
    { name: "My Progress", icon: TrendingUp },
    { name: "My Profile", icon: UserRound }
  ];

  useEffect(() => {
    if (
      activePage === "Study Materials" ||
      activePage === "AI PDF Summarizer"
    ) {
      fetchMaterials();
    }

    if (
      activePage === "My Notes" ||
      activePage === "AI Notes Summarizer"
    ) {
      fetchNotes();
    }

    if (activePage === "Quizzes") {
      fetchQuizzes();
      fetchQuizAttempts();
    }

    if (activePage === "My Progress") {
      fetchStudentProgress();
    }

    if (activePage === "Dashboard") {
      fetchStudyRecommendations();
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

  // ---------------- AI PDF SUMMARIZER ----------------

  const generatePdfSummary = async () => {
    if (!selectedMaterialId) {
      setError("Please select a PDF first.");
      return;
    }

    try {
      setError("");
      setMessage("");
      setPdfSummary("");
      setSummaryMaterial(null);
      setSummaryLoading(true);

      const response = await axios.post(
        `${API_URL}/api/ai/summarize/${selectedMaterialId}`,
        {},
        authConfig
      );

      setPdfSummary(response.data.summary || "");
      setSummaryMaterial(response.data.material || null);
      setMessage("PDF summary generated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.msg ||
        "Unable to summarize this PDF. Please try again."
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleMaterialSelection = (e) => {
    setSelectedMaterialId(e.target.value);
    setPdfSummary("");
    setSummaryMaterial(null);
    setMessage("");
    setError("");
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

  const generateNoteSummary = async () => {
    if (!selectedNoteId) {
      setError("Please select a note first.");
      return;
    }

    try {
      setError("");
      setMessage("");
      setNoteSummary("");
      setSummaryNote(null);
      setNoteSummaryLoading(true);

      const response = await axios.post(
        `${API_URL}/api/ai/summarize-note/${selectedNoteId}`,
        {},
        authConfig
      );

      setNoteSummary(response.data.summary || "");
      setSummaryNote(response.data.note || null);
      setMessage("Note summary generated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.msg ||
        "Unable to summarize this note. Please try again."
      );
    } finally {
      setNoteSummaryLoading(false);
    }
  };

  const handleNoteSelection = (e) => {
    setSelectedNoteId(e.target.value);
    setNoteSummary("");
    setSummaryNote(null);
    setMessage("");
    setError("");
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

  // ---------------- AI DOUBT SOLVER ----------------

  const askAiQuestion = async (e) => {
    e.preventDefault();

    const question = aiQuestion.trim();
    if (!question || aiLoading) return;

    setError("");
    setMessage("");
    setAiQuestion("");
    setAiMessages((previous) => [
      ...previous,
      { role: "user", content: question }
    ]);
    setAiLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/api/ai/ask`,
        { question },
        authConfig
      );

      setAiMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: response.data.answer || "No answer was returned."
        }
      ]);
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.msg ||
        "Unable to get an AI response. Please try again.";

      setAiMessages((previous) => [
        ...previous,
        { role: "assistant", content: errorMessage, isError: true }
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const clearAiChat = () => {
    setAiMessages([]);
    setAiQuestion("");
    setError("");
  };

    // ---------------- AI STUDY RECOMMENDATIONS ----------------

  const fetchStudyRecommendations = async () => {
    try {
      setRecommendationsLoading(true);
      setRecommendationsError("");

      const response = await axios.get(
        `${API_URL}/api/ai/study-recommendations`,
        authConfig
      );

      setStudyRecommendations(response.data);
    } catch (err) {
      setRecommendationsError(
        err.response?.data?.message ||
        err.response?.data?.msg ||
        "Unable to load AI study recommendations."
      );
    } finally {
      setRecommendationsLoading(false);
    }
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

                        {/* AI Study Recommendations */}

            <div style={styles.recommendationSection}>
              <div style={styles.recommendationHeader}>
                <div>
                  <h3>
                    <Sparkles
                      size={22}
                      color="#7c3aed"
                      style={{ verticalAlign: "middle" }}
                    />{" "}
                    AI Study Recommendations
                  </h3>
                  <p>
                    Personalized suggestions based on your quiz performance.
                  </p>
                </div>

                <button
                  type="button"
                  style={styles.primaryButton}
                  onClick={fetchStudyRecommendations}
                  disabled={recommendationsLoading}
                >
                  {recommendationsLoading ? "Analyzing..." : "Refresh"}
                </button>
              </div>

              {recommendationsLoading ? (
                <p>AI is analyzing your quiz performance. Please wait...</p>
              ) : recommendationsError ? (
                <p style={styles.errorMessage}>
                  {recommendationsError}
                </p>
              ) : studyRecommendations ? (
                <>
                  <div style={styles.recommendationStats}>
                    <div style={styles.recommendationStatCard}>
                      <Target size={25} color="#2563eb" />
                      <h3>Average Score</h3>
                      <h2>
                        {studyRecommendations.average_score ?? 0}%
                      </h2>
                    </div>

                    <div style={styles.recommendationStatCard}>
                      <ClipboardList size={25} color="#16a34a" />
                      <h3>Quizzes Analysed</h3>
                      <h2>
                        {studyRecommendations.total_quizzes_analysed ?? 0}
                      </h2>
                    </div>
                  </div>

                  {studyRecommendations.total_quizzes_analysed === 0 ? (
                    <p>
                      You have not attempted any quizzes yet. Complete a quiz
                      to receive personalized study recommendations.
                    </p>
                  ) : (
                    <>
                      <div style={styles.recommendationGroup}>
                        <h3> Your Strengths</h3>

                        {studyRecommendations.strengths?.length > 0 ? (
                          studyRecommendations.strengths.map((item, index) => (
                            <div
                              key={index}
                              style={styles.recommendationItem}
                            >
                              <span>
                                {typeof item === "string"
                                  ? item
                                  : item.title || item.description || JSON.stringify(item)}
                              </span>
                            </div>
                          ))
                        ) : (
                          <p>No strengths identified yet.</p>
                        )}
                      </div>

                      <div style={styles.recommendationGroup}>
                        <h3>Areas to Improve</h3>

                        {studyRecommendations.areas_to_improve?.length > 0 ? (
                          studyRecommendations.areas_to_improve.map(
                            (item, index) => (
                              <div
                                key={index}
                                style={styles.recommendationItem}
                              >
                                {typeof item === "string"
                                  ? item
                                  : item.title || item.description || JSON.stringify(item)}
                              </div>
                            )
                          )
                        ) : (
                          <p>
                            Great work! No specific weak areas were identified.
                          </p>
                        )}
                      </div>

                      <div style={styles.recommendationGroup}>
                        <h3>Recommended Actions</h3>

                        {studyRecommendations.recommendations?.length > 0 ? (
                          studyRecommendations.recommendations.map(
                            (item, index) => (
                              <div
                                key={index}
                                style={styles.recommendationCard}
                              >
                                <h4>
                                  {item.title || `Recommendation ${index + 1}`}
                                </h4>

                                {item.reason && (
                                  <p>
                                    <strong>Reason:</strong> {item.reason}
                                  </p>
                                )}

                                {item.action && (
                                  <p>
                                    <strong>Action:</strong> {item.action}
                                  </p>
                                )}
                              </div>
                            )
                          )
                        ) : (
                          <p>No recommendations available right now.</p>
                        )}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <p>Click Refresh to generate your study recommendations.</p>
              )}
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

      // ---------------- AI PDF SUMMARIZER PAGE ----------------

      case "AI PDF Summarizer":
        return (
          <>
            <div style={styles.aiHeader}>
              <div>
                <h2>AI PDF Summarizer</h2>
                <p>
                  Select a study material PDF and generate an easy-to-understand summary.
                </p>
              </div>

              <FileText size={35} color="#2563eb" />
            </div>

            <div style={styles.summaryCard}>
              <div style={styles.summaryHeader}>
                <Sparkles size={30} color="#7c3aed" />

                <div>
                  <h3>Generate PDF Summary</h3>
                  <p>
                    AI will read your selected PDF and prepare a summary.
                  </p>
                </div>
              </div>

              <label style={styles.summaryLabel}>
                Select Study Material
              </label>

              <select
                value={selectedMaterialId}
                onChange={handleMaterialSelection}
                style={styles.textInput}
                disabled={materialsLoading || summaryLoading}
              >
                <option value="">-- Select a PDF --</option>

                {materials.map((material) => (
                  <option key={material.id} value={material.id}>
                    {material.filename}
                  </option>
                ))}
              </select>

              {materialsLoading && (
                <p style={styles.summaryHint}>
                  Loading available study materials...
                </p>
              )}

              {!materialsLoading && materials.length === 0 && (
                <p style={styles.summaryHint}>
                  No PDFs are available. Ask your teacher to upload study materials first.
                </p>
              )}

              <div style={styles.summaryActions}>
                <button
                  type="button"
                  style={styles.primaryButton}
                  onClick={generatePdfSummary}
                  disabled={
                    summaryLoading ||
                    materialsLoading ||
                    !selectedMaterialId
                  }
                >
                  <Sparkles size={18} />
                  {summaryLoading ? "Generating Summary..." : "Generate Summary"}
                </button>

                <button
                  type="button"
                  style={styles.cancelButton}
                  onClick={fetchMaterials}
                  disabled={materialsLoading || summaryLoading}
                >
                  {materialsLoading ? "Refreshing..." : "Refresh PDFs"}
                </button>
              </div>

              {summaryLoading && (
                <div style={styles.summaryLoading}>
                  <Sparkles size={25} color="#7c3aed" />
                  <h3>Generating your summary...</h3>
                  <p>
                    Please wait. The AI is reading and summarizing your PDF.
                    This may take some time for larger documents.
                  </p>
                </div>
              )}
            </div>

            {pdfSummary && (
              <div style={styles.summaryResultCard}>
                <div style={styles.summaryResultHeader}>
                  <div>
                    <h3>Generated Summary</h3>

                    {summaryMaterial && (
                      <div style={styles.summaryFileInfo}>
                        <FileText size={17} />
                        <span>{summaryMaterial.filename}</span>

                        {summaryMaterial.total_pages && (
                          <span>
                            ({summaryMaterial.total_pages} pages)
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <Sparkles size={25} color="#7c3aed" />
                </div>

                <div style={styles.summaryContent}>
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({ node, ...props }) => (
                        <h1
                          style={{
                            fontSize: "25px",
                            margin: "18px 0 12px",
                            lineHeight: "1.3"
                          }}
                          {...props}
                        />
                      ),
                      h2: ({ node, ...props }) => (
                        <h2
                          style={{
                            fontSize: "21px",
                            margin: "18px 0 10px",
                            lineHeight: "1.4"
                          }}
                          {...props}
                        />
                      ),
                      h3: ({ node, ...props }) => (
                        <h3
                          style={{
                            fontSize: "18px",
                            margin: "15px 0 8px",
                            lineHeight: "1.4"
                          }}
                          {...props}
                        />
                      ),
                      p: ({ node, ...props }) => (
                        <p
                          style={{
                            margin: "10px 0",
                            lineHeight: "1.8"
                          }}
                          {...props}
                        />
                      ),
                      ul: ({ node, ...props }) => (
                        <ul
                          style={{
                            paddingLeft: "25px",
                            margin: "12px 0"
                          }}
                          {...props}
                        />
                      ),
                      ol: ({ node, ...props }) => (
                        <ol
                          style={{
                            paddingLeft: "25px",
                            margin: "12px 0"
                          }}
                          {...props}
                        />
                      ),
                      li: ({ node, ...props }) => (
                        <li
                          style={{
                            margin: "7px 0",
                            lineHeight: "1.7"
                          }}
                          {...props}
                        />
                      ),
                      blockquote: ({ node, ...props }) => (
                        <blockquote
                          style={{
                            borderLeft: "4px solid #7c3aed",
                            paddingLeft: "15px",
                            margin: "14px 0",
                            color: "var(--text-secondary)"
                          }}
                          {...props}
                        />
                      ),
                      table: ({ node, ...props }) => (
                        <div
                          style={{
                            overflowX: "auto",
                            margin: "15px 0"
                          }}
                        >
                          <table
                            style={{
                              width: "100%",
                              borderCollapse: "collapse",
                              fontSize: "14px"
                            }}
                            {...props}
                          />
                        </div>
                      ),
                      th: ({ node, ...props }) => (
                        <th
                          style={{
                            border: "1px solid var(--border-color)",
                            padding: "10px",
                            background: "var(--app-bg)",
                            textAlign: "left"
                          }}
                          {...props}
                        />
                      ),
                      td: ({ node, ...props }) => (
                        <td
                          style={{
                            border: "1px solid var(--border-color)",
                            padding: "10px",
                            textAlign: "left"
                          }}
                          {...props}
                        />
                      ),
                      pre: ({ node, ...props }) => (
                        <pre
                          style={{
                            background: "#1e293b",
                            color: "#f8fafc",
                            padding: "15px",
                            borderRadius: "9px",
                            overflowX: "auto",
                            fontSize: "13px",
                            lineHeight: "1.6",
                            margin: "12px 0"
                          }}
                          {...props}
                        />
                      ),
                      code: ({ node, className, children, ...props }) => {
                        const isBlockCode = Boolean(className);

                        return (
                          <code
                            className={className}
                            style={
                              isBlockCode
                                ? {
                                    color: "#f8fafc",
                                    fontSize: "13px",
                                    fontFamily: "Consolas, monospace"
                                  }
                                : {
                                    background: "#e2e8f0",
                                    color: "var(--text-primary)",
                                    padding: "2px 5px",
                                    borderRadius: "4px",
                                    fontSize: "0.92em",
                                    fontFamily: "Consolas, monospace"
                                  }
                            }
                            {...props}
                          >
                            {children}
                          </code>
                        );
                      },
                      hr: ({ node, ...props }) => (
                        <hr
                          style={{
                            border: "none",
                            borderTop: "1px solid var(--border-color)",
                            margin: "18px 0"
                          }}
                          {...props}
                        />
                      )
                    }}
                  >
                    {pdfSummary}
                  </ReactMarkdown>
                </div>
              </div>
            )}
          </>
        );

      // ---------------- AI NOTES SUMMARIZER PAGE ----------------

      case "AI Notes Summarizer":
        return (
          <>
            <div style={styles.aiHeader}>
              <div>
                <h2>AI Notes Summarizer</h2>
                <p>Choose one of your saved notes and generate a clear, easy-to-understand summary.</p>
              </div>
              <Sparkles size={35} color="#7c3aed" />
            </div>

            <div style={styles.summaryCard}>
              <div style={styles.summaryHeader}>
                <NotebookPen size={30} color="#7c3aed" />
                <div>
                  <h3>Generate Notes Summary</h3>
                  <p>AI will summarize the content of your selected note.</p>
                </div>
              </div>

              <label style={styles.summaryLabel}>Select Your Note</label>
              <select
                value={selectedNoteId}
                onChange={handleNoteSelection}
                style={styles.textInput}
                disabled={notesLoading || noteSummaryLoading}
              >
                <option value="">-- Select a saved note --</option>
                {notes.map((note) => (
                  <option key={note.id} value={note.id}>
                    {note.title}
                  </option>
                ))}
              </select>

              {notesLoading && (
                <p style={styles.summaryHint}>Loading your saved notes...</p>
              )}

              {!notesLoading && notes.length === 0 && (
                <p style={styles.summaryHint}>You have no saved notes yet. Create a note in My Notes first.</p>
              )}

              <div style={styles.summaryActions}>
                <button
                  type="button"
                  style={styles.primaryButton}
                  onClick={generateNoteSummary}
                  disabled={notesLoading || noteSummaryLoading || !selectedNoteId}
                >
                  <Sparkles size={18} />
                  {noteSummaryLoading ? "Generating Summary..." : "Generate Summary"}
                </button>

                <button
                  type="button"
                  style={styles.cancelButton}
                  onClick={fetchNotes}
                  disabled={notesLoading || noteSummaryLoading}
                >
                  {notesLoading ? "Refreshing..." : "Refresh Notes"}
                </button>
              </div>

              {noteSummaryLoading && (
                <div style={styles.summaryLoading}>
                  <Sparkles size={25} color="#7c3aed" />
                  <h3>Generating your note summary...</h3>
                  <p>Please wait while AI reads and summarizes your saved note.</p>
                </div>
              )}
            </div>

            {noteSummary && (
              <div style={styles.summaryResultCard}>
                <div style={styles.summaryResultHeader}>
                  <div>
                    <h3>Generated Summary</h3>
                    {summaryNote && (
                      <div style={styles.summaryFileInfo}>
                        <NotebookPen size={17} />
                        <span>{summaryNote.title}</span>
                      </div>
                    )}
                  </div>
                  <Sparkles size={25} color="#7c3aed" />
                </div>

                <div style={styles.summaryContent}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {noteSummary}
                  </ReactMarkdown>
                </div>
              </div>
            )}
          </>
        );

      case "AI Doubt Solver":
        return (
          <>
            <div style={styles.aiHeader}>
              <div>
                <h2>AI Doubt Solver</h2>
                <p>Ask questions and get simple, step-by-step explanations.</p>
              </div>
              <Sparkles size={34} color="#7c3aed" />
            </div>

            <div style={styles.aiChatCard}>
              <div style={styles.aiChatToolbar}>
                <div style={styles.aiAssistantTitle}>
                  <div style={styles.aiAvatar}>
                    <Sparkles size={20} />
                  </div>
                  <div>
                    <strong>Study Assistant AI</strong>
                    <small style={styles.aiOnlineText}>Powered by Groq</small>
                  </div>
                </div>

                <button
                  type="button"
                  style={styles.clearChatButton}
                  onClick={clearAiChat}
                  disabled={aiLoading || aiMessages.length === 0}
                >
                  Clear Chat
                </button>
              </div>

              <div style={styles.aiMessages}>
                {aiMessages.length === 0 ? (
                  <div style={styles.aiWelcome}>
                    <Sparkles size={38} color="#7c3aed" />
                    <h3>How can I help you study today?</h3>
                    <p>Ask about programming, mathematics, science, or any topic you are learning.</p>
                    <div style={styles.aiSuggestions}>
                      <button
                        type="button"
                        style={styles.aiSuggestionButton}
                        onClick={() => setAiQuestion("Explain Python variables with an example.")}
                      >
                        Explain Python variables
                      </button>
                      <button
                        type="button"
                        style={styles.aiSuggestionButton}
                        onClick={() => setAiQuestion("What is object-oriented programming?")}
                      >
                        What is OOP?
                      </button>
                    </div>
                  </div>
                ) : (
                  aiMessages.map((chat, index) => (
                    <div
                      key={index}
                      style={{
                        ...styles.aiMessageRow,
                        ...(chat.role === "user" ? styles.aiUserRow : styles.aiAssistantRow)
                      }}
                    >
                      <div
                        style={{
                          ...styles.aiMessageBubble,
                          ...(chat.role === "user" ? styles.aiUserBubble : styles.aiAssistantBubble),
                          ...(chat.isError ? styles.aiErrorBubble : {})
                        }}
                      >
                        <strong style={styles.aiMessageLabel}>
                          {chat.role === "user" ? "You" : "Study Assistant AI"}
                        </strong>

                        {chat.role === "assistant" && !chat.isError ? (
                          <div style={styles.aiMessageText}>
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={{
                                h1: ({ node, ...props }) => (
                                  <h1
                                    style={{
                                      fontSize: "23px",
                                      margin: "16px 0 10px",
                                      lineHeight: "1.3"
                                    }}
                                    {...props}
                                  />
                                ),
                                h2: ({ node, ...props }) => (
                                  <h2
                                    style={{
                                      fontSize: "20px",
                                      margin: "15px 0 9px",
                                      lineHeight: "1.3"
                                    }}
                                    {...props}
                                  />
                                ),
                                h3: ({ node, ...props }) => (
                                  <h3
                                    style={{
                                      fontSize: "17px",
                                      margin: "13px 0 8px",
                                      lineHeight: "1.4"
                                    }}
                                    {...props}
                                  />
                                ),
                                p: ({ node, ...props }) => (
                                  <p
                                    style={{
                                      margin: "9px 0",
                                      lineHeight: "1.7"
                                    }}
                                    {...props}
                                  />
                                ),
                                ul: ({ node, ...props }) => (
                                  <ul
                                    style={{
                                      paddingLeft: "24px",
                                      margin: "10px 0"
                                    }}
                                    {...props}
                                  />
                                ),
                                ol: ({ node, ...props }) => (
                                  <ol
                                    style={{
                                      paddingLeft: "24px",
                                      margin: "10px 0"
                                    }}
                                    {...props}
                                  />
                                ),
                                li: ({ node, ...props }) => (
                                  <li
                                    style={{
                                      margin: "6px 0",
                                      lineHeight: "1.6"
                                    }}
                                    {...props}
                                  />
                                ),
                                blockquote: ({ node, ...props }) => (
                                  <blockquote
                                    style={{
                                      borderLeft: "4px solid #7c3aed",
                                      paddingLeft: "14px",
                                      margin: "12px 0",
                                      color: "var(--text-secondary)"
                                    }}
                                    {...props}
                                  />
                                ),
                                table: ({ node, ...props }) => (
                                  <div
                                    style={{
                                      overflowX: "auto",
                                      margin: "14px 0"
                                    }}
                                  >
                                    <table
                                      style={{
                                        width: "100%",
                                        borderCollapse: "collapse",
                                        fontSize: "14px"
                                      }}
                                      {...props}
                                    />
                                  </div>
                                ),
                                th: ({ node, ...props }) => (
                                  <th
                                    style={{
                                      border: "1px solid var(--border-color)",
                                      padding: "10px",
                                      background: "var(--app-bg)",
                                      textAlign: "left"
                                    }}
                                    {...props}
                                  />
                                ),
                                td: ({ node, ...props }) => (
                                  <td
                                    style={{
                                      border: "1px solid var(--border-color)",
                                      padding: "10px",
                                      textAlign: "left"
                                    }}
                                    {...props}
                                  />
                                ),
                                pre: ({ node, ...props }) => (
                                  <pre
                                    style={{
                                      background: "#1e293b",
                                      color: "#f8fafc",
                                      padding: "15px",
                                      borderRadius: "9px",
                                      overflowX: "auto",
                                      fontSize: "13px",
                                      lineHeight: "1.6",
                                      margin: "12px 0"
                                    }}
                                    {...props}
                                  />
                                ),
                                code: ({ node, className, children, ...props }) => {
                                  const isBlockCode = Boolean(className);

                                  return (
                                    <code
                                      className={className}
                                      style={
                                        isBlockCode
                                          ? {
                                              color: "#f8fafc",
                                              fontSize: "13px",
                                              fontFamily: "Consolas, monospace"
                                            }
                                          : {
                                              background: "#e2e8f0",
                                              color: "var(--text-primary)",
                                              padding: "2px 5px",
                                              borderRadius: "4px",
                                              fontSize: "0.92em",
                                              fontFamily: "Consolas, monospace"
                                            }
                                      }
                                      {...props}
                                    >
                                      {children}
                                    </code>
                                  );
                                },
                                hr: ({ node, ...props }) => (
                                  <hr
                                    style={{
                                      border: "none",
                                      borderTop: "1px solid var(--border-color)",
                                      margin: "16px 0"
                                    }}
                                    {...props}
                                  />
                                )
                              }}
                            >
                              {chat.content}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          <p style={styles.aiMessageText}>{chat.content}</p>
                        )}
                      </div>
                    </div>
                  ))
                )}

                {aiLoading && (
                  <div style={{ ...styles.aiMessageRow, ...styles.aiAssistantRow }}>
                    <div style={{ ...styles.aiMessageBubble, ...styles.aiAssistantBubble }}>
                      <strong style={styles.aiMessageLabel}>Study Assistant AI</strong>
                      <p style={styles.aiMessageText}>Thinking... Please wait.</p>
                    </div>
                  </div>
                )}
              </div>

              <form onSubmit={askAiQuestion} style={styles.aiInputForm}>
                <textarea
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  placeholder="Type your question here..."
                  rows={2}
                  maxLength={4000}
                  style={styles.aiQuestionInput}
                  disabled={aiLoading}
                />
                <button
                  type="submit"
                  style={styles.aiSendButton}
                  disabled={aiLoading || !aiQuestion.trim()}
                >
                  <Send size={18} />
                  {aiLoading ? "Sending..." : "Ask AI"}
                </button>
              </form>
              <small style={styles.aiDisclaimer}>
                AI responses may contain mistakes. Verify important information with your study materials.
              </small>
            </div>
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
        case "AI Study Planner":
          return <StudyPlanner />;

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
    background: "var(--app-bg)",
    fontFamily: "Arial, sans-serif",
    color: "var(--text-primary)"
  },

  sidebar: {
    width: "250px",
    background: "var(--surface)",
    padding: "25px 15px",
    display: "flex",
    flexDirection: "column",
    borderRight: "1px solid var(--border-color)",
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
    color: "var(--text-secondary)",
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
    background: "var(--surface)",
    borderBottom: "1px solid var(--border-color)",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "15px 30px"
  },

  userName: {
    color: "var(--text-secondary)",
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
    background: "var(--surface)",
    padding: "25px",
    borderRadius: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
  },

  welcomeCard: {
    background: "var(--surface)",
    padding: "25px",
    borderRadius: "12px",
    marginTop: "25px"
  },

  formCard: {
    background: "var(--surface)",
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
    border: "1px solid var(--border-color)",
    borderRadius: "8px",
    fontSize: "15px"
  },

  textArea: {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    padding: "13px",
    margin: "15px 0",
    border: "1px solid var(--border-color)",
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
    background: "var(--surface-secondary)",
    color: "var(--text-primary)",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  },

  sectionHeading: {
    marginTop: "35px",
    marginBottom: "20px"
  },

  itemCard: {
    background: "var(--surface)",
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
    background: "var(--surface)",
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
    background: "var(--surface)",
    padding: "25px",
    borderRadius: "12px",
    marginTop: "20px"
  },

  // Quiz styles

  quizCard: {
    background: "var(--surface)",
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
    background: "var(--surface)",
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
    border: "1px solid var(--border-color)",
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
    background: "var(--surface-secondary)",
    color: "var(--text-primary)",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  },

  resultCard: {
    background: "var(--surface)",
    padding: "30px",
    borderRadius: "12px",
    marginTop: "25px"
  },

  scoreText: {
    color: "#2563eb",
    fontSize: "40px"
  },

  reviewCard: {
    background: "var(--surface-secondary)",
    padding: "18px",
    borderRadius: "8px",
    marginBottom: "15px"
  },

  attemptCard: {
    background: "var(--surface)",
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
    background: "var(--surface)",
    padding: "25px",
    borderRadius: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
  },

  progressSection: {
    background: "var(--surface)",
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
    borderBottom: "1px solid var(--border-color)"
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
    color: "var(--text-secondary)",
    margin: "25px 0 15px"
  },

  flashcardStudyCard: {
    background: "var(--surface-secondary)",
    border: "1px solid var(--border-color)",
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
    color: "var(--text-secondary)",
    margin: "25px 0"
  },

  flashcardNavigation: {
    display: "flex",
    justifyContent: "space-between",
    gap: "15px",
    marginTop: "20px"
  },

  // AI PDF Summarizer styles

  summaryCard: {
    background: "var(--surface)",
    border: "1px solid var(--border-color)",
    borderRadius: "14px",
    padding: "28px",
    marginTop: "25px",
    marginBottom: "30px"
  },

  summaryHeader: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
    marginBottom: "25px"
  },

  summaryLabel: {
    display: "block",
    fontWeight: "bold",
    marginBottom: "10px",
    color: "var(--text-primary)"
  },

  summaryHint: {
    color: "var(--text-secondary)",
    fontSize: "14px",
    margin: "10px 0 18px"
  },

  summaryActions: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
    marginTop: "20px"
  },

  summaryLoading: {
    background: "#f5f3ff",
    border: "1px solid var(--border-color)",
    borderRadius: "10px",
    padding: "22px",
    marginTop: "25px",
    textAlign: "center",
    color: "#5b21b6"
  },

  summaryResultCard: {
    background: "var(--surface)",
    border: "1px solid var(--border-color)",
    borderRadius: "14px",
    marginTop: "25px",
    overflow: "hidden"
  },

  summaryResultHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px",
    padding: "20px 25px",
    borderBottom: "1px solid var(--border-color)",
    background: "var(--surface-secondary)"
  },

  summaryFileInfo: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "8px",
    color: "var(--text-secondary)",
    fontSize: "13px",
    marginTop: "8px"
  },

  summaryContent: {
    padding: "25px",
    lineHeight: "1.8",
    overflowWrap: "anywhere"
  },

  // AI Doubt Solver styles

  aiHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px"
  },

  aiChatCard: {
    background: "var(--surface)",
    border: "1px solid var(--border-color)",
    borderRadius: "14px",
    marginTop: "24px",
    overflow: "hidden"
  },

  aiChatToolbar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px",
    padding: "18px 22px",
    borderBottom: "1px solid var(--border-color)"
  },

  aiAssistantTitle: {
    display: "flex",
    alignItems: "center",
    gap: "12px"
  },

  aiAvatar: {
    width: "42px",
    height: "42px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#f3e8ff",
    color: "#7c3aed"
  },

  aiOnlineText: {
    display: "block",
    color: "var(--text-secondary)",
    fontSize: "12px",
    marginTop: "4px"
  },

  clearChatButton: {
    padding: "9px 13px",
    border: "1px solid var(--border-color)",
    borderRadius: "7px",
    background: "var(--surface)",
    color: "var(--text-secondary)",
    cursor: "pointer"
  },

  aiMessages: {
    minHeight: "340px",
    maxHeight: "520px",
    overflowY: "auto",
    padding: "24px",
    background: "var(--surface-secondary)"
  },

  aiWelcome: {
    minHeight: "290px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    color: "var(--text-secondary)"
  },

  aiSuggestions: {
    display: "flex",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "15px"
  },

  aiSuggestionButton: {
    padding: "10px 13px",
    border: "1px solid var(--border-color)",
    borderRadius: "20px",
    background: "var(--surface)",
    color: "#6d28d9",
    cursor: "pointer"
  },

  aiMessageRow: {
    display: "flex",
    marginBottom: "18px"
  },

  aiUserRow: {
    justifyContent: "flex-end"
  },

  aiAssistantRow: {
    justifyContent: "flex-start"
  },

  aiMessageBubble: {
    maxWidth: "82%",
    padding: "14px 17px",
    borderRadius: "12px",
    lineHeight: "1.6",
    overflowWrap: "anywhere"
  },

  aiUserBubble: {
    background: "#2563eb",
    color: "#ffffff",
    borderBottomRightRadius: "3px"
  },

  aiAssistantBubble: {
    background: "var(--surface)",
    color: "var(--text-primary)",
    border: "1px solid var(--border-color)",
    borderBottomLeftRadius: "3px"
  },

  aiErrorBubble: {
    border: "1px solid #fecaca",
    color: "#b91c1c"
  },

  aiMessageLabel: {
    display: "block",
    fontSize: "12px",
    marginBottom: "7px",
    opacity: 0.8
  },

  aiMessageText: {
    margin: 0,
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere"
  },

  aiInputForm: {
    display: "flex",
    alignItems: "stretch",
    gap: "12px",
    padding: "18px 20px 10px"
  },

  aiQuestionInput: {
    flex: 1,
    minWidth: 0,
    resize: "vertical",
    padding: "13px",
    border: "1px solid var(--border-color)",
    borderRadius: "9px",
    fontFamily: "Arial, sans-serif",
    fontSize: "14px"
  },

  aiSendButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "stretch",
    gap: "8px",
    padding: "0 20px",
    border: "none",
    borderRadius: "9px",
    background: "#2563eb",
    color: "#ffffff",
    cursor: "pointer",
    whiteSpace: "nowrap"
  },

  aiDisclaimer: {
    display: "block",
    color: "#94a3b8",
    padding: "0 20px 16px",
    fontSize: "11px"
  },

    // AI Study Recommendations styles

  recommendationSection: {
    background: "var(--surface)",
    padding: "25px",
    borderRadius: "12px",
    marginTop: "25px",
    border: "1px solid var(--border-color)"
  },

  recommendationHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap",
    marginBottom: "20px"
  },

  recommendationStats: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "15px",
    marginBottom: "25px"
  },

  recommendationStatCard: {
    background: "var(--surface-secondary)",
    padding: "20px",
    borderRadius: "10px"
  },

  recommendationGroup: {
    marginTop: "25px",
    paddingTop: "15px",
    borderTop: "1px solid var(--border-color)"
  },

  recommendationItem: {
    background: "var(--surface-secondary)",
    padding: "12px",
    borderRadius: "8px",
    margin: "10px 0",
    lineHeight: "1.6"
  },

  recommendationCard: {
    background: "#f5f3ff",
    border: "1px solid var(--border-color)",
    padding: "18px",
    borderRadius: "10px",
    marginTop: "12px",
    lineHeight: "1.6"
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