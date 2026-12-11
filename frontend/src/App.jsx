import ThemeToggle from "./components/ThemeToggle";
import StudentDashboard from "./components/StudentDashboard";
import AIQuizGenerator from "./components/AIQuizGenerator";
import AIFlashcardGenerator from "./components/AIFlashcardGenerator";
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "http://127.0.0.1:5000";

// -------------------- TEACHER DASHBOARD --------------------

function TeacherDashboard({ user, onLogout }) {
  const [materials, setMaterials] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [quizzes, setQuizzes] = useState([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(false);
  const [creatingQuiz, setCreatingQuiz] = useState(false);

  const [performance, setPerformance] = useState([]);
  const [loadingPerformance, setLoadingPerformance] = useState(false);

  // Flashcard states
  const [flashcards, setFlashcards] = useState([]);
  const [loadingFlashcards, setLoadingFlashcards] = useState(false);
  const [savingFlashcard, setSavingFlashcard] = useState(false);
  const [editingFlashcardId, setEditingFlashcardId] = useState(null);
  const [flashcardSubject, setFlashcardSubject] = useState("");
  const [flashcardQuestion, setFlashcardQuestion] = useState("");
  const [flashcardAnswer, setFlashcardAnswer] = useState("");

  const [quizTitle, setQuizTitle] = useState("");
  const [quizDescription, setQuizDescription] = useState("");
  const [questions, setQuestions] = useState([
    {
      question: "",
      options: ["", "", "", ""],
      answer_index: 0,
    },
  ]);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
  });

  // -------------------- STUDY MATERIALS --------------------

  const fetchMaterials = async () => {
    setLoadingMaterials(true);
    setError("");

    try {
      const response = await axios.get(`${API_URL}/api/materials`, {
        headers: getHeaders(),
      });

      setMaterials(response.data.materials || []);
    } catch (err) {
      setError(err.response?.data?.msg || "Could not load study materials");
    } finally {
      setLoadingMaterials(false);
    }
  };

  // -------------------- QUIZ MANAGEMENT --------------------

  const fetchQuizzes = async () => {
    setLoadingQuizzes(true);

    try {
      const response = await axios.get(`${API_URL}/api/quizzes`, {
        headers: getHeaders(),
      });

      setQuizzes(response.data.quizzes || []);
    } catch (err) {
      setError(err.response?.data?.msg || "Could not load quizzes");
    } finally {
      setLoadingQuizzes(false);
    }
  };

  // -------------------- STUDENT PERFORMANCE --------------------

  const fetchPerformance = async () => {
    setLoadingPerformance(true);
    setError("");

    try {
      const response = await axios.get(
        `${API_URL}/api/teacher/performance`,
        {
          headers: getHeaders(),
        }
      );

      setPerformance(response.data.attempts || []);
    } catch (err) {
      setError(
        err.response?.data?.msg || "Could not load student performance"
      );
    } finally {
      setLoadingPerformance(false);
    }
  };

  // -------------------- FLASHCARD MANAGEMENT --------------------

  const fetchFlashcards = async () => {
    setLoadingFlashcards(true);
    setError("");

    try {
      const response = await axios.get(`${API_URL}/api/flashcards`, {
        headers: getHeaders(),
      });

      setFlashcards(response.data.flashcards || []);
    } catch (err) {
      setError(err.response?.data?.msg || "Could not load flashcards");
    } finally {
      setLoadingFlashcards(false);
    }
  };

  const resetFlashcardForm = () => {
    setFlashcardSubject("");
    setFlashcardQuestion("");
    setFlashcardAnswer("");
    setEditingFlashcardId(null);
  };

  const handleCreateFlashcard = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (
      !flashcardSubject.trim() ||
      !flashcardQuestion.trim() ||
      !flashcardAnswer.trim()
    ) {
      setError("Please fill in all flashcard fields.");
      return;
    }

    const flashcardData = {
      subject: flashcardSubject.trim(),
      question: flashcardQuestion.trim(),
      answer: flashcardAnswer.trim(),
    };

    setSavingFlashcard(true);

    try {
      const response = await axios.post(
        `${API_URL}/api/flashcards`,
        flashcardData,
        { headers: getHeaders() }
      );

      setMessage(response.data.message || "Flashcard created successfully.");
      resetFlashcardForm();
      await fetchFlashcards();
    } catch (err) {
      setError(err.response?.data?.msg || "Could not create flashcard.");
    } finally {
      setSavingFlashcard(false);
    }
  };

  const handleEditFlashcard = (flashcard) => {
    setEditingFlashcardId(flashcard.id);
    setFlashcardSubject(flashcard.subject || "");
    setFlashcardQuestion(flashcard.question || "");
    setFlashcardAnswer(flashcard.answer || "");
    setMessage("");
    setError("");

    document.getElementById("flashcard-form")?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const handleUpdateFlashcard = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (
      !flashcardSubject.trim() ||
      !flashcardQuestion.trim() ||
      !flashcardAnswer.trim()
    ) {
      setError("Please fill in all flashcard fields.");
      return;
    }

    setSavingFlashcard(true);

    try {
      const response = await axios.put(
        `${API_URL}/api/flashcards/${editingFlashcardId}`,
        {
          subject: flashcardSubject.trim(),
          question: flashcardQuestion.trim(),
          answer: flashcardAnswer.trim(),
        },
        { headers: getHeaders() }
      );

      setMessage(response.data.message || "Flashcard updated successfully.");
      resetFlashcardForm();
      await fetchFlashcards();
    } catch (err) {
      setError(err.response?.data?.msg || "Could not update flashcard.");
    } finally {
      setSavingFlashcard(false);
    }
  };

  const handleDeleteFlashcard = async (flashcardId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this flashcard?"
    );

    if (!confirmed) return;

    setMessage("");
    setError("");

    try {
      const response = await axios.delete(
        `${API_URL}/api/flashcards/${flashcardId}`,
        { headers: getHeaders() }
      );

      setMessage(response.data.message || "Flashcard deleted successfully.");

      if (editingFlashcardId === flashcardId) {
        resetFlashcardForm();
      }

      await fetchFlashcards();
    } catch (err) {
      setError(err.response?.data?.msg || "Could not delete flashcard.");
    }
  };

  // Load dashboard data
  useEffect(() => {
    fetchMaterials();
    fetchQuizzes();
    fetchPerformance();
    fetchFlashcards();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!selectedFile) {
      setError("Please select a PDF file first.");
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are allowed.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    setUploading(true);
    setMessage("");
    setError("");

    try {
      const response = await axios.post(
        `${API_URL}/api/materials`,
        formData,
        { headers: getHeaders() }
      );

      setMessage(response.data.message);
      setSelectedFile(null);
      e.target.reset();

      await fetchMaterials();
    } catch (err) {
      setError(err.response?.data?.msg || "Study material upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (material) => {
    setError("");
    setMessage("");

    try {
      const response = await axios.get(
        `${API_URL}/api/materials/${material.id}/download`,
        {
          headers: getHeaders(),
          responseType: "blob",
        }
      );

      const fileURL = window.URL.createObjectURL(
        new Blob([response.data], { type: "application/pdf" })
      );

      const link = document.createElement("a");
      link.href = fileURL;
      link.download = material.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(fileURL);
    } catch (err) {
      setError("Could not download the PDF.");
    }
  };

  const handleDelete = async (materialId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this study material?"
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await axios.delete(
        `${API_URL}/api/materials/${materialId}`,
        { headers: getHeaders() }
      );

      setMessage(response.data.message);
      await fetchMaterials();
    } catch (err) {
      setError(
        err.response?.data?.msg || "Could not delete study material"
      );
    }
  };

  // -------------------- QUIZ FORM FUNCTIONS --------------------

  const addQuestion = () => {
    setQuestions((previous) => [
      ...previous,
      {
        question: "",
        options: ["", "", "", ""],
        answer_index: 0,
      },
    ]);
  };

  const removeQuestion = (questionIndex) => {
    if (questions.length === 1) {
      setError("A quiz must have at least one question.");
      return;
    }

    setQuestions((previous) =>
      previous.filter((_, index) => index !== questionIndex)
    );

    setError("");
  };

  const updateQuestion = (questionIndex, value) => {
    setQuestions((previous) =>
      previous.map((question, index) =>
        index === questionIndex
          ? { ...question, question: value }
          : question
      )
    );
  };

  const updateOption = (questionIndex, optionIndex, value) => {
    setQuestions((previous) =>
      previous.map((question, index) => {
        if (index !== questionIndex) return question;

        const updatedOptions = [...question.options];
        updatedOptions[optionIndex] = value;

        return { ...question, options: updatedOptions };
      })
    );
  };

  const updateCorrectAnswer = (questionIndex, answerIndex) => {
    setQuestions((previous) =>
      previous.map((question, index) =>
        index === questionIndex
          ? { ...question, answer_index: answerIndex }
          : question
      )
    );
  };

  const handleCreateQuiz = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!quizTitle.trim()) {
      setError("Please enter a quiz title.");
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      if (!questions[i].question.trim()) {
        setError(`Please enter question ${i + 1}.`);
        return;
      }

      if (questions[i].options.some((option) => !option.trim())) {
        setError(`Please fill all four options for question ${i + 1}.`);
        return;
      }
    }

    const quizData = {
      title: quizTitle.trim(),
      description: quizDescription.trim(),
      questions: questions.map((question) => ({
        question: question.question.trim(),
        options: question.options.map((option) => option.trim()),
        answer_index: question.answer_index,
      })),
    };

    setCreatingQuiz(true);

    try {
      const response = await axios.post(
        `${API_URL}/api/quizzes`,
        quizData,
        { headers: getHeaders() }
      );

      setMessage(response.data.message);
      setQuizTitle("");
      setQuizDescription("");

      setQuestions([
        {
          question: "",
          options: ["", "", "", ""],
          answer_index: 0,
        },
      ]);

      await fetchQuizzes();
    } catch (err) {
      setError(err.response?.data?.msg || "Could not create quiz.");
    } finally {
      setCreatingQuiz(false);
    }
  };

  // -------------------- TEACHER DASHBOARD UI --------------------

  return (
    <div className="teacher-dashboard" style={styles.teacherContainer}>
      <div style={styles.teacherHeader}>
        <div>
          <h1 style={styles.teacherTitle}>Teacher Dashboard</h1>
          <p style={styles.teacherSubtitle}>
            Welcome back, {user.name}!
          </p>
        </div>

        <button onClick={onLogout} style={styles.logoutButton}>
          Logout
        </button>
      </div>

      <div style={styles.teacherCard}>
        <h2>Welcome to AI Study Assistant</h2>
        <p>
          You are logged in as a teacher. Manage study materials, create
          quizzes, and prepare flashcards for your students.
        </p>
      </div>

      {message && <p style={styles.successMessage}>{message}</p>}
      {error && <p style={styles.errorMessage}>{error}</p>}

      {/* STUDY MATERIALS */}

      <div style={styles.sectionCard}>
        <h2 style={styles.sectionTitle}>Study Materials</h2>

        <p style={styles.sectionDescription}>
          Upload and manage PDF learning materials for your students.
        </p>

        <form onSubmit={handleUpload} style={styles.uploadForm}>
          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => {
              setSelectedFile(e.target.files[0] || null);
              setError("");
            }}
            style={styles.fileInput}
          />

          <button
            type="submit"
            disabled={uploading}
            style={styles.uploadButton}
          >
            {uploading ? "Uploading..." : "Upload PDF"}
          </button>
        </form>

        <div style={styles.materialHeader}>
          <h3>Uploaded Materials</h3>

          <button
            type="button"
            onClick={fetchMaterials}
            style={styles.refreshButton}
          >
            Refresh
          </button>
        </div>

        {loadingMaterials ? (
          <p>Loading materials...</p>
        ) : materials.length === 0 ? (
          <p style={styles.emptyMessage}>
            No study materials uploaded yet.
          </p>
        ) : (
          <div style={styles.materialList}>
            {materials.map((material) => (
              <div key={material.id} style={styles.materialItem}>
                <div style={styles.materialInfo}>
                  <strong>{material.filename}</strong>

                  <small>
                    Uploaded:{" "}
                    {new Date(material.uploaded_at).toLocaleString()}
                  </small>
                </div>

                <div style={styles.materialActions}>
                  <button
                    type="button"
                    onClick={() => handleDownload(material)}
                    style={styles.downloadButton}
                  >
                    Download
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(material.id)}
                    style={styles.deleteButton}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CREATE QUIZ */}

      <div style={styles.sectionCard}>
        <h2 style={styles.sectionTitle}>Create Quiz</h2>

        <p style={styles.sectionDescription}>
          Create questions and select the correct answer for each question.
        </p>

        <form onSubmit={handleCreateQuiz}>
          <div style={styles.quizField}>
            <label style={styles.fieldLabel}>Quiz Title</label>

            <input
              type="text"
              value={quizTitle}
              onChange={(e) => setQuizTitle(e.target.value)}
              placeholder="Example: Python Basics Quiz"
              maxLength={200}
              required
              style={styles.quizInput}
            />
          </div>

          <div style={styles.quizField}>
            <label style={styles.fieldLabel}>Description</label>

            <textarea
              value={quizDescription}
              onChange={(e) => setQuizDescription(e.target.value)}
              placeholder="Enter quiz description"
              rows={3}
              style={styles.quizTextarea}
            />
          </div>

          {questions.map((question, questionIndex) => (
            <div key={questionIndex} style={styles.questionCard}>
              <div style={styles.questionHeader}>
                <h3>Question {questionIndex + 1}</h3>

                <button
                  type="button"
                  onClick={() => removeQuestion(questionIndex)}
                  style={styles.removeQuestionButton}
                >
                  Remove
                </button>
              </div>

              <input
                type="text"
                value={question.question}
                onChange={(e) =>
                  updateQuestion(questionIndex, e.target.value)
                }
                placeholder="Enter your question"
                style={styles.quizInput}
                required
              />

              <p style={styles.correctAnswerHint}>
                Enter four options and select the correct answer.
              </p>

              {question.options.map((option, optionIndex) => (
                <div key={optionIndex} style={styles.optionRow}>
                  <input
                    type="radio"
                    name={`correct-answer-${questionIndex}`}
                    checked={question.answer_index === optionIndex}
                    onChange={() =>
                      updateCorrectAnswer(questionIndex, optionIndex)
                    }
                  />

                  <input
                    type="text"
                    value={option}
                    onChange={(e) =>
                      updateOption(
                        questionIndex,
                        optionIndex,
                        e.target.value
                      )
                    }
                    placeholder={`Option ${optionIndex + 1}`}
                    style={styles.optionInput}
                    required
                  />

                  <span style={styles.optionLabel}>
                    {optionIndex === question.answer_index
                      ? "Correct answer"
                      : ""}
                  </span>
                </div>
              ))}
            </div>
          ))}

          <div style={styles.quizActions}>
            <button
              type="button"
              onClick={addQuestion}
              style={styles.addQuestionButton}
            >
              + Add Question
            </button>

            <button
              type="submit"
              disabled={creatingQuiz}
              style={styles.createQuizButton}
            >
              {creatingQuiz ? "Creating Quiz..." : "Create Quiz"}
            </button>
          </div>
        </form>
      </div>

      {/* AI QUIZ GENERATOR */}

      <div style={styles.sectionCard}>
        <AIQuizGenerator onQuizCreated={fetchQuizzes} />
      </div>

      {/* MANAGE QUIZZES */}

      <div style={styles.sectionCard}>
        <div style={styles.materialHeader}>
          <div>
            <h2 style={styles.sectionTitle}>Manage Quizzes</h2>

            <p style={styles.sectionDescription}>
              View quizzes available to your students.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchQuizzes}
            style={styles.refreshButton}
          >
            Refresh
          </button>
        </div>

        {loadingQuizzes ? (
          <p>Loading quizzes...</p>
        ) : quizzes.length === 0 ? (
          <p style={styles.emptyMessage}>
            No quizzes created yet. Create your first quiz above.
          </p>
        ) : (
          <div style={styles.materialList}>
            {quizzes.map((quiz) => (
              <div key={quiz.id} style={styles.quizListItem}>
                <div style={styles.materialInfo}>
                  <strong>{quiz.title}</strong>

                  <span>{quiz.description || "No description"}</span>

                  <small>
                    Questions: {quiz.question_count}
                  </small>

                  <small>
                    Created:{" "}
                    {new Date(quiz.created_at).toLocaleString()}
                  </small>
                </div>

                <span style={styles.quizStatus}>Available</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FLASHCARD MANAGEMENT */}

      <div style={styles.sectionCard}>
        <h2 style={styles.sectionTitle}>Flashcard Management</h2>

        <p style={styles.sectionDescription}>
          Create and manage revision flashcards for your students.
        </p>
        <AIFlashcardGenerator
        onFlashcardsSaved={fetchFlashcards}
        />
        <form
          id="flashcard-form"
          onSubmit={
            editingFlashcardId
              ? handleUpdateFlashcard
              : handleCreateFlashcard
          }
          style={styles.flashcardForm}
        >
          <div style={styles.quizField}>
            <label style={styles.fieldLabel}>Subject</label>

            <input
              type="text"
              value={flashcardSubject}
              onChange={(e) => setFlashcardSubject(e.target.value)}
              placeholder="Example: Python"
              maxLength={100}
              required
              style={styles.quizInput}
            />
          </div>

          <div style={styles.quizField}>
            <label style={styles.fieldLabel}>Question</label>

            <textarea
              value={flashcardQuestion}
              onChange={(e) => setFlashcardQuestion(e.target.value)}
              placeholder="Enter the flashcard question"
              rows={3}
              required
              style={styles.quizTextarea}
            />
          </div>

          <div style={styles.quizField}>
            <label style={styles.fieldLabel}>Answer</label>

            <textarea
              value={flashcardAnswer}
              onChange={(e) => setFlashcardAnswer(e.target.value)}
              placeholder="Enter the answer"
              rows={4}
              required
              style={styles.quizTextarea}
            />
          </div>

          <div style={styles.quizActions}>
            <button
              type="submit"
              disabled={savingFlashcard}
              style={styles.createQuizButton}
            >
              {savingFlashcard
                ? "Saving..."
                : editingFlashcardId
                  ? "Update Flashcard"
                  : "Create Flashcard"}
            </button>

            {editingFlashcardId && (
              <button
                type="button"
                onClick={resetFlashcardForm}
                style={styles.addQuestionButton}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>

        <div style={styles.materialHeader}>
          <div>
            <h3>Created Flashcards</h3>
            <p style={styles.sectionDescription}>
              Manage your revision questions and answers.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchFlashcards}
            disabled={loadingFlashcards}
            style={styles.refreshButton}
          >
            {loadingFlashcards ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loadingFlashcards ? (
          <p>Loading flashcards...</p>
        ) : flashcards.length === 0 ? (
          <p style={styles.emptyMessage}>
            No flashcards created yet. Create your first flashcard above.
          </p>
        ) : (
          <div style={styles.flashcardList}>
            {flashcards.map((flashcard) => (
              <div key={flashcard.id} style={styles.flashcardItem}>
                <div style={styles.flashcardContent}>
                  <span style={styles.flashcardSubject}>
                    {flashcard.subject}
                  </span>

                  <h3 style={styles.flashcardQuestion}>
                    {flashcard.question}
                  </h3>

                  <p style={styles.flashcardAnswer}>
                    {flashcard.answer}
                  </p>
                </div>

                <div style={styles.flashcardActions}>
                  <button
                    type="button"
                    onClick={() => handleEditFlashcard(flashcard)}
                    style={styles.editButton}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteFlashcard(flashcard.id)}
                    style={styles.deleteButton}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* STUDENT PERFORMANCE */}

      <div style={styles.sectionCard}>
        <div style={styles.materialHeader}>
          <div>
            <h2 style={styles.sectionTitle}>Student Performance</h2>

            <p style={styles.sectionDescription}>
              Monitor quiz results and track your students' progress.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchPerformance}
            style={styles.refreshButton}
          >
            Refresh
          </button>
        </div>

        {loadingPerformance ? (
          <p>Loading student performance...</p>
        ) : performance.length === 0 ? (
          <p style={styles.emptyMessage}>
            No quiz attempts available yet.
          </p>
        ) : (
          <div style={styles.performanceWrapper}>
            <table style={styles.performanceTable}>
              <thead>
                <tr>
                  <th style={styles.performanceTh}>Student</th>
                  <th style={styles.performanceTh}>Quiz</th>
                  <th style={styles.performanceTh}>Score</th>
                  <th style={styles.performanceTh}>Percentage</th>
                  <th style={styles.performanceTh}>Attempted At</th>
                </tr>
              </thead>

              <tbody>
                {performance.map((attempt) => (
                  <tr key={attempt.id}>
                    <td style={styles.performanceTd}>
                      <strong>{attempt.student_name}</strong>
                      <br />
                      <small>{attempt.student_email}</small>
                    </td>

                    <td style={styles.performanceTd}>
                      {attempt.quiz_title}
                    </td>

                    <td style={styles.performanceTd}>
                      {attempt.score} / {attempt.total_questions}
                    </td>

                    <td style={styles.performanceTd}>
                      <span
                        style={{
                          ...styles.performancePercentage,
                          background:
                            attempt.percentage >= 50
                              ? "#dcfce7"
                              : "#fee2e2",
                          color:
                            attempt.percentage >= 50
                              ? "#166534"
                              : "#b91c1c",
                        }}
                      >
                        {attempt.percentage}%
                      </span>
                    </td>

                    <td style={styles.performanceTd}>
                      {new Date(attempt.attempted_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* PROFILE */}

      <div style={styles.profileCard}>
        <h3>My Profile</h3>
        <p><strong>Name:</strong> {user.name}</p>
        <p><strong>Email:</strong> {user.email}</p>
        <p><strong>Role:</strong> {user.role}</p>
      </div>
    </div>
  );
}


// -------------------- ADMIN DASHBOARD --------------------

function AdminDashboard({ user, onLogout }) {
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState("");
  const [usersMessage, setUsersMessage] = useState("");
  const [editingRoles, setEditingRoles] = useState({});
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [deletingUserId, setDeletingUserId] = useState(null);

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const fetchDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(`${API_URL}/api/admin/dashboard`, {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
        },
      });

      setStatistics(response.data.statistics || {});
    } catch (err) {
      setError(
        err.response?.data?.msg ||
          err.response?.data?.message ||
          "Could not load admin dashboard statistics."
      );
    } finally {
      setLoading(false);
    }
  };

  // -------------------- ADMIN USER MANAGEMENT --------------------

  const fetchUsers = async () => {
    setLoadingUsers(true);
    setUsersError("");

    try {
      const response = await axios.get(`${API_URL}/api/admin/users`, {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
        },
      });

      const loadedUsers = response.data.users || [];

      setUsers(loadedUsers);

      setEditingRoles(
        Object.fromEntries(
          loadedUsers.map((item) => [item.id, item.role])
        )
      );
    } catch (err) {
      setUsersError(
        err.response?.data?.msg ||
          err.response?.data?.message ||
          "Could not load users."
      );
    } finally {
      setLoadingUsers(false);
    }
  };

  // Search and role filtering
  const filteredUsers = users.filter((item) => {
    const search = searchTerm.trim().toLowerCase();

    const matchesSearch =
      item.name?.toLowerCase().includes(search) ||
      item.email?.toLowerCase().includes(search);

    const matchesRole =
      roleFilter === "all" || item.role === roleFilter;

    return matchesSearch && matchesRole;
  });

  const updateUserRole = async (userId) => {
    const selectedRole = editingRoles[userId];
    const currentUser = users.find((item) => item.id === userId);

    if (
      !currentUser ||
      !selectedRole ||
      selectedRole === currentUser.role
    ) {
      return;
    }

    setUpdatingUserId(userId);
    setUsersError("");
    setUsersMessage("");

    try {
      const response = await axios.patch(
        `${API_URL}/api/admin/users/${userId}/role`,
        { role: selectedRole },
        {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
          },
        }
      );

      const updatedUser = response.data.user;

      setUsers((previous) =>
        previous.map((item) =>
          item.id === userId
            ? { ...item, role: updatedUser.role }
            : item
        )
      );

      setEditingRoles((previous) => ({
        ...previous,
        [userId]: updatedUser.role,
      }));

      setUsersMessage(
        response.data.message || "User role updated successfully."
      );

      await fetchDashboard();
    } catch (err) {
      setUsersError(
        err.response?.data?.msg ||
          err.response?.data?.message ||
          "Could not update user role."
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  // -------------------- DELETE USER --------------------

  const deleteUser = async (targetUser) => {
    if (
      !targetUser ||
      targetUser.role === "admin" ||
      Number(targetUser.id) === Number(user.id)
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete ${targetUser.name} (${targetUser.email})? This will also delete their related study materials, notes, flashcards, quizzes, and associated quiz attempts. This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingUserId(targetUser.id);
    setUsersError("");
    setUsersMessage("");

    try {
      const response = await axios.delete(
        `${API_URL}/api/admin/users/${targetUser.id}`,
        {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
          },
        }
      );

      setUsersMessage(
        response.data.message || "User deleted successfully."
      );

      await Promise.all([fetchUsers(), fetchDashboard()]);
    } catch (err) {
      setUsersError(
        err.response?.data?.msg ||
          err.response?.data?.message ||
          "Could not delete user."
      );
    } finally {
      setDeletingUserId(null);
    }
  };

  useEffect(() => {
    fetchDashboard();
    fetchUsers();
  }, []);

  const statisticCards = [
    { label: "Total Users", value: statistics?.total_users, color: "#2563eb" },
    { label: "Students", value: statistics?.total_students, color: "#0891b2" },
    { label: "Teachers", value: statistics?.total_teachers, color: "#7c3aed" },
    { label: "Admins", value: statistics?.total_admins, color: "#d97706" },
    { label: "Study Materials", value: statistics?.total_materials, color: "#059669" },
    { label: "Quizzes", value: statistics?.total_quizzes, color: "#db2777" },
    { label: "Quiz Attempts", value: statistics?.total_attempts, color: "#4f46e5" },
  ];

  return (
    <div className="teacher-dashboard" style={styles.teacherContainer}>
      <div style={styles.teacherHeader}>
        <div>
          <h1 style={styles.adminTitle}>Admin Dashboard</h1>
          <p style={styles.teacherSubtitle}>Welcome, {user.name}!</p>
        </div>

        <button onClick={onLogout} style={styles.logoutButton}>
          Logout
        </button>
      </div>

      <div style={styles.adminWelcomeCard}>
        <h2 style={styles.adminWelcomeTitle}>Platform Overview</h2>
        <p style={styles.sectionDescription}>
          Monitor users, learning materials, quizzes, and student activity
          across AI Study Assistant.
        </p>
      </div>

      {/* SYSTEM STATISTICS */}

      <div style={styles.adminSectionHeader}>
        <div>
          <h2 style={styles.sectionTitle}>System Statistics</h2>
          <p style={styles.sectionDescription}>
            A quick summary of the platform.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchDashboard}
          disabled={loading}
          style={styles.refreshButton}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && <p style={styles.errorMessage}>{error}</p>}

      {loading && !statistics ? (
        <p style={styles.emptyMessage}>Loading dashboard statistics...</p>
      ) : statistics ? (
        <div style={styles.adminStatsGrid}>
          {statisticCards.map((card) => (
            <div key={card.label} style={styles.adminStatCard}>
              <div
                style={{
                  ...styles.adminStatAccent,
                  background: card.color,
                }}
              />

              <p style={styles.adminStatLabel}>{card.label}</p>

              <h2 style={styles.adminStatValue}>
                {card.value ?? 0}
              </h2>
            </div>
          ))}
        </div>
      ) : null}

      {/* ADMIN USER MANAGEMENT */}

      <div style={styles.sectionCard}>
        <div style={styles.adminSectionHeader}>
          <div>
            <h2 style={styles.sectionTitle}>User Management</h2>

            <p style={styles.sectionDescription}>
              Search users, filter by role, update roles, and delete user accounts.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchUsers}
            disabled={loadingUsers}
            style={styles.refreshButton}
          >
            {loadingUsers ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {usersError && (
          <p style={styles.errorMessage}>{usersError}</p>
        )}

        {usersMessage && (
          <p style={styles.successMessage}>{usersMessage}</p>
        )}

        {/* SEARCH AND FILTER */}

        <div
          style={{
            display: "flex",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "20px",
          }}
        >
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              flex: 1,
              minWidth: "220px",
              padding: "12px",
              border: "1px solid #cbd5e1",
              borderRadius: "7px",
              fontSize: "14px",
              boxSizing: "border-box",
            }}
          />

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            style={{
              minWidth: "160px",
              padding: "12px",
              border: "1px solid #cbd5e1",
              borderRadius: "7px",
              background: "#ffffff",
              color: "#334155",
              fontSize: "14px",
            }}
          >
            <option value="all">All Roles</option>
            <option value="student">Students</option>
            <option value="teacher">Teachers</option>
            <option value="admin">Admins</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setRoleFilter("all");
            }}
            style={styles.addQuestionButton}
          >
            Clear Filters
          </button>
        </div>

        <p style={{ color: "#64748b", fontSize: "14px" }}>
          Showing {filteredUsers.length} of {users.length} users
        </p>

        {loadingUsers && users.length === 0 ? (
          <p style={styles.emptyMessage}>Loading users...</p>
        ) : users.length === 0 ? (
          <p style={styles.emptyMessage}>No users found.</p>
        ) : filteredUsers.length === 0 ? (
          <p style={styles.emptyMessage}>
            No users match your search or selected role.
          </p>
        ) : (
          <div style={styles.performanceWrapper}>
            <table style={styles.performanceTable}>
              <thead>
                <tr>
                  <th style={styles.performanceTh}>User ID</th>
                  <th style={styles.performanceTh}>Full Name</th>
                  <th style={styles.performanceTh}>Email</th>
                  <th style={styles.performanceTh}>Current Role</th>
                  <th style={styles.performanceTh}>Change Role</th>
                  <th style={styles.performanceTh}>Update Role</th>
                  <th style={styles.performanceTh}>Delete User</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((item) => (
                  <tr key={item.id}>
                    <td style={styles.performanceTd}>{item.id}</td>

                    <td style={styles.performanceTd}>{item.name}</td>

                    <td style={styles.performanceTd}>{item.email}</td>

                    <td style={styles.performanceTd}>
                      <span style={{ textTransform: "capitalize" }}>
                        {item.role}
                      </span>
                    </td>

                    <td style={styles.performanceTd}>
                      {item.role === "admin" ? (
                        <span>Admin account protected</span>
                      ) : (
                        <select
                          value={editingRoles[item.id] || item.role}
                          onChange={(e) =>
                            setEditingRoles((previous) => ({
                              ...previous,
                              [item.id]: e.target.value,
                            }))
                          }
                          disabled={updatingUserId === item.id}
                          style={{
                            padding: "8px 10px",
                            border: "1px solid #cbd5e1",
                            borderRadius: "6px",
                            background: "#ffffff",
                          }}
                        >
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                        </select>
                      )}
                    </td>

                    <td style={styles.performanceTd}>
                      {item.role === "admin" ? (
                        <span>-</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateUserRole(item.id)}
                          disabled={
                            updatingUserId === item.id ||
                            !editingRoles[item.id] ||
                            editingRoles[item.id] === item.role
                          }
                          style={{
                            ...styles.uploadButton,
                            opacity:
                              updatingUserId === item.id ||
                              !editingRoles[item.id] ||
                              editingRoles[item.id] === item.role
                                ? 0.55
                                : 1,
                            cursor:
                              updatingUserId === item.id ||
                              !editingRoles[item.id] ||
                              editingRoles[item.id] === item.role
                                ? "not-allowed"
                                : "pointer",
                          }}
                        >
                          {updatingUserId === item.id ? "Saving..." : "Save"}
                        </button>
                      )}
                    </td>

                    <td style={styles.performanceTd}>
                      {item.role === "admin" ? (
                        <span>Protected</span>
                      ) : Number(item.id) === Number(user.id) ? (
                        <span>Your account</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => deleteUser(item)}
                          disabled={deletingUserId === item.id}
                          style={{
                            background: "#dc2626",
                            color: "#ffffff",
                            padding: "9px 13px",
                            border: "none",
                            borderRadius: "6px",
                            cursor:
                              deletingUserId === item.id
                                ? "not-allowed"
                                : "pointer",
                            opacity: deletingUserId === item.id ? 0.6 : 1,
                            fontWeight: "600",
                          }}
                        >
                          {deletingUserId === item.id ? "Deleting..." : "Delete"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADMIN PROFILE */}

      <div style={styles.profileCard}>
        <h3>Admin Profile</h3>
        <p><strong>Name:</strong> {user.name}</p>
        <p><strong>Email:</strong> {user.email}</p>
        <p><strong>Role:</strong> {user.role}</p>
      </div>
    </div>
  );
}


// -------------------- MAIN APPLICATION --------------------

function App() {
  const [status, setStatus] = useState("Checking...");
  const [activeForm, setActiveForm] = useState("login");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [loggedInUser, setLoggedInUser] = useState(null);

  const [name, setName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  useEffect(() => {
    axios
      .get(`${API_URL}/api/health`)
      .then((response) => {
        setStatus(response.data.message);
      })
      .catch(() => {
        setStatus("Backend connection failed");
      });

    const token = sessionStorage.getItem("access_token");

    if (token) {
      axios
        .get(`${API_URL}/api/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        .then((response) => {
          setLoggedInUser(response.data.user);
        })
        .catch(() => {
          sessionStorage.removeItem("access_token");
          setLoggedInUser(null);
        });
    }
  }, []);

  // Student Registration
  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await axios.post(`${API_URL}/api/register`, {
        name,
        email: registerEmail,
        password: registerPassword,
      });

      setMessage(response.data.message);
      setLoginEmail(registerEmail);

      setName("");
      setRegisterEmail("");
      setRegisterPassword("");

      setActiveForm("login");
    } catch (error) {
      setMessage(error.response?.data?.msg || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  // Login with JWT
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await axios.post(`${API_URL}/api/login`, {
        email: loginEmail,
        password: loginPassword,
      });

      const token = response.data.access_token;

      sessionStorage.setItem("access_token", token);

      const profileResponse = await axios.get(
        `${API_URL}/api/profile`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setLoggedInUser(profileResponse.data.user);
      setLoginPassword("");
      setMessage("");
    } catch (error) {
      sessionStorage.removeItem("access_token");
      setMessage(error.response?.data?.msg || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const handleLogout = () => {
    sessionStorage.removeItem("access_token");

    setLoggedInUser(null);
    setLoginEmail("");
    setLoginPassword("");
    setMessage("You have logged out successfully.");
    setActiveForm("login");
  };

  // Role-based dashboard navigation
  if (loggedInUser) {
    if (loggedInUser.role === "student") {
      return (
        <>
          <ThemeToggle />
          <StudentDashboard
            user={loggedInUser}
            onLogout={handleLogout}
          />
        </>
      );
    }

    if (loggedInUser.role === "teacher") {
      return (
        <>
          <ThemeToggle />
          <TeacherDashboard
            user={loggedInUser}
            onLogout={handleLogout}
          />
        </>
      );
    }

    if (loggedInUser.role === "admin") {
      return (
        <>
          <ThemeToggle />
          <AdminDashboard
            user={loggedInUser}
            onLogout={handleLogout}
          />
        </>
      );
    }
  }

  // Login and Registration Page
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.heading}>AI Study Assistant</h1>

        <p style={styles.status}>
          Backend: {status}
        </p>

        <h2 style={styles.formHeading}>
          {activeForm === "login" ? "Login" : "Create Account"}
        </h2>

        <p style={styles.subtitle}>
          {activeForm === "login"
            ? "Login to continue your learning journey."
            : "Register to get started with AI Study Assistant."}
        </p>

        <div style={styles.tabs}>
          <button
            type="button"
            onClick={() => {
              setActiveForm("login");
              setMessage("");
            }}
            style={{
              ...styles.tab,
              ...(activeForm === "login" ? styles.activeTab : {}),
            }}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveForm("register");
              setMessage("");
            }}
            style={{
              ...styles.tab,
              ...(activeForm === "register" ? styles.activeTab : {}),
            }}
          >
            Register
          </button>
        </div>

        {activeForm === "register" && (
          <form onSubmit={handleRegister} style={styles.form}>
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
              style={styles.input}
            />

            <input
              type="email"
              placeholder="Email Address"
              value={registerEmail}
              onChange={(e) => setRegisterEmail(e.target.value)}
              maxLength={120}
              required
              style={styles.input}
            />

            <input
              type="password"
              placeholder="Password (minimum 8 characters)"
              value={registerPassword}
              onChange={(e) => setRegisterPassword(e.target.value)}
              minLength={8}
              required
              style={styles.input}
            />

            <button type="submit" disabled={loading} style={styles.button}>
              {loading ? "Registering..." : "Create Account"}
            </button>
          </form>
        )}

        {activeForm === "login" && (
          <form onSubmit={handleLogin} style={styles.form}>
            <input
              type="email"
              placeholder="Email Address"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              required
              style={styles.input}
            />

            <input
              type="password"
              placeholder="Password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              required
              style={styles.input}
            />

            <button type="submit" disabled={loading} style={styles.button}>
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>
        )}

        {message && (
          <p style={styles.message} role="status">
            {message}
          </p>
        )}

        <p style={styles.footer}>
          AI Study Assistant | Student and Teacher Portal
        </p>
      </div>
    </div>
  );
}


// -------------------- APPLICATION STYLING --------------------

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "#f1f5f9",
    fontFamily: "Arial, sans-serif",
    padding: "20px",
  },

  card: {
    background: "#ffffff",
    width: "100%",
    maxWidth: "420px",
    padding: "35px 30px",
    borderRadius: "14px",
    boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
    boxSizing: "border-box",
  },

  heading: {
    textAlign: "center",
    color: "#2563eb",
    fontSize: "30px",
    fontWeight: "700",
    marginBottom: "10px",
    lineHeight: "1.3",
  },

  status: {
    textAlign: "center",
    color: "#64748b",
    fontSize: "13px",
    marginBottom: "28px",
  },

  formHeading: {
    textAlign: "center",
    color: "#1e293b",
    fontSize: "24px",
    fontWeight: "600",
    marginBottom: "12px",
  },

  subtitle: {
    textAlign: "center",
    color: "#64748b",
    fontSize: "14px",
    marginBottom: "22px",
  },

  tabs: {
    display: "flex",
    gap: "10px",
    marginBottom: "22px",
  },

  tab: {
    flex: 1,
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "#ffffff",
    color: "#334155",
    cursor: "pointer",
    fontSize: "15px",
    fontWeight: "500",
  },

  activeTab: {
    background: "#2563eb",
    color: "#ffffff",
    borderColor: "#2563eb",
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: "15px",
  },

  input: {
    width: "100%",
    height: "48px",
    padding: "12px 14px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "14px",
    outline: "none",
    boxSizing: "border-box",
    background: "#ffffff",
    color: "#1e293b",
  },

  button: {
    width: "100%",
    padding: "14px",
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontSize: "15px",
    fontWeight: "600",
    marginTop: "5px",
  },

  message: {
    textAlign: "center",
    color: "#15803d",
    marginTop: "18px",
    fontSize: "14px",
  },

  footer: {
    textAlign: "center",
    color: "#94a3b8",
    fontSize: "12px",
    marginTop: "28px",
  },

  teacherContainer: {
    minHeight: "100vh",
    background: "#f1f5f9",
    padding: "30px",
    fontFamily: "Arial, sans-serif",
    boxSizing: "border-box",
  },

  teacherHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    marginBottom: "30px",
  },

  teacherTitle: {
    color: "#1e293b",
    margin: "0 0 8px",
  },

  teacherSubtitle: {
    color: "#64748b",
    margin: 0,
  },

  logoutButton: {
    background: "#dc2626",
    color: "#ffffff",
    border: "none",
    borderRadius: "7px",
    padding: "12px 22px",
    cursor: "pointer",
    fontWeight: "600",
  },

  teacherCard: {
    background: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    marginBottom: "25px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
  },

  sectionCard: {
    background: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    marginBottom: "25px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
  },

  sectionTitle: {
    color: "#1e293b",
    marginTop: 0,
  },

  sectionDescription: {
    color: "#64748b",
  },

  uploadForm: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    margin: "20px 0",
  },

  fileInput: {
    flex: 1,
    minWidth: "220px",
    padding: "10px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
  },

  uploadButton: {
    background: "#2563eb",
    color: "#ffffff",
    padding: "12px 20px",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "600",
  },

  successMessage: {
    color: "#15803d",
    fontSize: "14px",
    marginBottom: "15px",
  },

  errorMessage: {
    color: "#dc2626",
    fontSize: "14px",
    marginBottom: "15px",
  },

  materialHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "25px",
    marginBottom: "15px",
  },

  refreshButton: {
    background: "#e2e8f0",
    color: "#1e293b",
    padding: "9px 15px",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },

  emptyMessage: {
    color: "#64748b",
    padding: "15px 0",
  },

  materialList: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },

  materialItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    padding: "15px",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
  },

  materialInfo: {
    display: "flex",
    flexDirection: "column",
    gap: "7px",
    color: "#1e293b",
    overflowWrap: "anywhere",
  },

  materialActions: {
    display: "flex",
    gap: "8px",
  },

  downloadButton: {
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    padding: "9px 13px",
    cursor: "pointer",
  },

  deleteButton: {
    background: "#dc2626",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    padding: "9px 13px",
    cursor: "pointer",
  },

  quizField: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    marginBottom: "18px",
  },

  fieldLabel: {
    color: "#334155",
    fontWeight: "600",
    fontSize: "14px",
  },

  quizInput: {
    width: "100%",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "14px",
    boxSizing: "border-box",
    outline: "none",
    background: "#ffffff",
    color: "#1e293b",
  },

  quizTextarea: {
    width: "100%",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "14px",
    boxSizing: "border-box",
    resize: "vertical",
    fontFamily: "Arial, sans-serif",
    background: "#ffffff",
    color: "#1e293b",
  },

  questionCard: {
      border: "1px solid var(--border-color)",
      borderRadius: "9px",
      padding: "18px",
      marginTop: "20px",
      background: "var(--surface-secondary)",
      color: "var(--text-primary)",


  },

  questionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    marginBottom: "15px",
  },

  removeQuestionButton: {
    background: "#fee2e2",
    color: "#b91c1c",
    border: "none",
    borderRadius: "6px",
    padding: "8px 12px",
    cursor: "pointer",
  },

  correctAnswerHint: {
    color: "#64748b",
    fontSize: "13px",
    margin: "15px 0 10px",
  },

  optionRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "10px",
  },

  optionInput: {
    flex: 1,
    minWidth: 0,
    padding: "10px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    fontSize: "14px",
    background: "#ffffff",
    color: "#1e293b",
  },

  optionLabel: {
    color: "#15803d",
    fontSize: "12px",
    minWidth: "90px",
  },

  quizActions: {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
    marginTop: "22px",
  },

  addQuestionButton: {
    background: "#e2e8f0",
    color: "#1e293b",
    border: "none",
    borderRadius: "7px",
    padding: "12px 18px",
    cursor: "pointer",
    fontWeight: "600",
  },

  createQuizButton: {
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "7px",
    padding: "12px 22px",
    cursor: "pointer",
    fontWeight: "600",
  },

  quizListItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    padding: "16px",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
  },

  quizStatus: {
    background: "#dcfce7",
    color: "#166534",
    padding: "7px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
  },

  // Flashcard styles
  flashcardForm: {
    marginTop: "20px",
  },

  flashcardList: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: "16px",
    marginTop: "15px",
  },

  flashcardItem: {
  border: "1px solid var(--border-color)",
  borderRadius: "10px",
  padding: "18px",
  background: "var(--surface-secondary)",
  color: "var(--text-primary)",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  gap: "15px",
  minWidth: 0,
  },

  flashcardContent: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    overflowWrap: "anywhere",
  },

  flashcardSubject: {
  display: "inline-block",
  width: "fit-content",
  background: "var(--surface-secondary)",
  color: "#3b82f6",
  padding: "6px 10px",
  borderRadius: "20px",
  fontSize: "12px",
  fontWeight: "600",
  },

  flashcardQuestion: {
  color: "var(--text-primary)",
  fontSize: "16px",
  margin: 0,
  lineHeight: "1.5",
  },

  flashcardAnswer: {
  color: "var(--text-secondary)",
  fontSize: "14px",
  lineHeight: "1.6",
  margin: 0,
  whiteSpace: "pre-wrap",
  },

  flashcardActions: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },

  editButton: {
    background: "#e0e7ff",
    color: "#3730a3",
    border: "none",
    borderRadius: "6px",
    padding: "9px 15px",
    cursor: "pointer",
    fontWeight: "600",
  },

  performanceWrapper: {
    width: "100%",
    overflowX: "auto",
    marginTop: "15px",
  },

  performanceTable: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "750px",
    textAlign: "left",
  },

  performanceTh: {
    background: "#f1f5f9",
    color: "#334155",
    padding: "14px",
    borderBottom: "1px solid #cbd5e1",
    fontSize: "14px",
    whiteSpace: "nowrap",
  },

  performanceTd: {
    padding: "14px",
    borderBottom: "1px solid #e2e8f0",
    color: "#334155",
    fontSize: "14px",
    verticalAlign: "middle",
  },

  performancePercentage: {
    padding: "6px 10px",
    borderRadius: "20px",
    fontWeight: "600",
    fontSize: "13px",
    display: "inline-block",
  },

  adminTitle: {
    color: "#2563eb",
    fontSize: "38px",
    margin: "0 0 12px",
  },

  adminWelcomeCard: {
    background: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    marginBottom: "25px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
  },

  adminWelcomeTitle: {
    color: "#1e293b",
    marginTop: 0,
    marginBottom: "10px",
  },

  adminSectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "18px",
  },

  adminStatsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: "18px",
    marginBottom: "25px",
  },

  adminStatCard: {
    position: "relative",
    background: "var(--surface)",
    color: "var(--text-primary)",
    padding: "22px",
    borderRadius: "12px",
    boxShadow: "0 4px 15px var(--shadow-color)",
    overflow: "hidden",
  },

  adminStatAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "5px",
    height: "100%",
  },

  adminStatLabel: {
    color: "var(--text-secondary)",
    fontSize: "14px",
    margin: "0 0 12px",
  },

  adminStatValue: {
    color: "var(--text-primary)",
    fontSize: "32px",
    margin: 0,
  },

  profileCard: {
    background: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
  },
};

export default App;
