
import { useState } from "react";
import axios from "axios";

const API_URL = "http://127.0.0.1:5000";

function AIQuizGenerator({ onQuizCreated }) {
  const [topic, setTopic] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [questionCount, setQuestionCount] = useState(5);

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
    "Content-Type": "application/json",
  });

  const generateQuiz = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setQuiz(null);

    if (!topic.trim()) {
      setError("Please enter a quiz topic.");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/api/ai/generate-quiz`,
        {
          topic: topic.trim(),
          source_text: sourceText.trim(),
          question_count: Number(questionCount),
        },
        { headers: getHeaders() }
      );

      setQuiz(response.data.quiz);
      setMessage("Quiz generated successfully. Review it before saving.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.msg ||
        "Unable to generate quiz. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const updateQuestion = (index, value) => {
    setQuiz((previous) => ({
      ...previous,
      questions: previous.questions.map((question, i) =>
        i === index ? { ...question, question: value } : question
      ),
    }));
  };

  const updateOption = (questionIndex, optionIndex, value) => {
    setQuiz((previous) => ({
      ...previous,
      questions: previous.questions.map((question, i) => {
        if (i !== questionIndex) return question;

        const options = [...question.options];
        options[optionIndex] = value;

        return { ...question, options };
      }),
    }));
  };

  const updateAnswer = (questionIndex, answerIndex) => {
    setQuiz((previous) => ({
      ...previous,
      questions: previous.questions.map((question, i) =>
        i === questionIndex
          ? { ...question, answer_index: answerIndex }
          : question
      ),
    }));
  };

  const saveQuiz = async () => {
    setError("");
    setMessage("");

    if (!quiz?.title?.trim()) {
      setError("Please enter a quiz title.");
      return;
    }

    for (let i = 0; i < quiz.questions.length; i++) {
      const question = quiz.questions[i];

      if (!question.question.trim()) {
        setError(`Please enter question ${i + 1}.`);
        return;
      }

      if (
        !Array.isArray(question.options) ||
        question.options.length !== 4 ||
        question.options.some((option) => !option.trim())
      ) {
        setError(`Please fill all four options for question ${i + 1}.`);
        return;
      }
    }

    const quizData = {
      title: quiz.title.trim(),
      description: (quiz.description || "").trim(),
      questions: quiz.questions.map((question) => ({
        question: question.question.trim(),
        options: question.options.map((option) => option.trim()),
        answer_index: Number(question.answer_index),
      })),
    };

    setSaving(true);

    try {
      const response = await axios.post(
        `${API_URL}/api/quizzes`,
        quizData,
        { headers: getHeaders() }
      );

      setMessage(
        response.data.message || "Quiz saved successfully."
      );

      setQuiz(null);
      setTopic("");
      setSourceText("");

      if (onQuizCreated) {
        await onQuizCreated();
      }
    } catch (err) {
      setError(
        err.response?.data?.msg ||
        err.response?.data?.message ||
        "Could not save quiz."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ai-quiz-generator" style={styles.container}>
      <style>{`
        .ai-quiz-generator {
          transition: background 0.25s ease, color 0.25s ease;
        }

        :root[data-theme="dark"] .ai-quiz-generator {
          background: var(--surface) !important;
          color: var(--text-primary) !important;
          border: 1px solid var(--border-color);
        }

        :root[data-theme="dark"] .ai-quiz-generator h2,
        :root[data-theme="dark"] .ai-quiz-generator h3,
        :root[data-theme="dark"] .ai-quiz-generator h4,
        :root[data-theme="dark"] .ai-quiz-generator label {
          color: var(--text-primary) !important;
        }

        :root[data-theme="dark"] .ai-quiz-generator p {
          color: var(--text-secondary);
        }

        :root[data-theme="dark"] .ai-quiz-generator .ai-quiz-preview {
          border-color: var(--border-color) !important;
        }

        :root[data-theme="dark"] .ai-quiz-generator .ai-question-card {
          background: var(--surface-secondary) !important;
          border-color: var(--border-color) !important;
        }

        :root[data-theme="dark"] .ai-quiz-generator input:not([type="radio"]),
        :root[data-theme="dark"] .ai-quiz-generator textarea,
        :root[data-theme="dark"] .ai-quiz-generator select {
          background: var(--input-bg) !important;
          color: var(--text-primary) !important;
          border-color: var(--border-color) !important;
        }

        :root[data-theme="dark"] .ai-quiz-generator input::placeholder,
        :root[data-theme="dark"] .ai-quiz-generator textarea::placeholder {
          color: var(--text-secondary) !important;
        }

        :root[data-theme="dark"] .ai-quiz-generator option {
          background: var(--surface);
          color: var(--text-primary);
        }

        :root[data-theme="dark"] .ai-quiz-generator .ai-quiz-hint {
          color: var(--text-secondary) !important;
        }
      `}</style>

      <h2 style={styles.heading}>AI Quiz Generator</h2>

      <p style={styles.description}>
        Generate multiple-choice questions automatically using AI.
      </p>

      <form onSubmit={generateQuiz}>
        <label style={styles.label}>Quiz Topic</label>

        <input
          style={styles.input}
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Example: Python Programming"
        />

        <label style={styles.label}>
          Source Text (Optional)
        </label>

        <textarea
          style={styles.textarea}
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          placeholder="Paste notes or study material here..."
          maxLength={20000}
        />

        <label style={styles.label}>Number of Questions</label>

        <select
          style={styles.input}
          value={questionCount}
          onChange={(e) => setQuestionCount(e.target.value)}
        >
          {[3, 5, 8, 10, 15].map((count) => (
            <option key={count} value={count}>
              {count} Questions
            </option>
          ))}
        </select>

        <button
          type="submit"
          style={styles.generateButton}
          disabled={loading}
        >
          {loading ? "Generating..." : "Generate Quiz"}
        </button>
      </form>

      {message && <p style={styles.success}>{message}</p>}
      {error && <p style={styles.error}>{error}</p>}

      {quiz && (
        <div className="ai-quiz-preview" style={styles.preview}>
          <h3>Review Generated Quiz</h3>

          <label style={styles.label}>Quiz Title</label>

          <input
            style={styles.input}
            value={quiz.title}
            onChange={(e) =>
              setQuiz({ ...quiz, title: e.target.value })
            }
          />

          <label style={styles.label}>Description</label>

          <textarea
            style={styles.textarea}
            value={quiz.description || ""}
            onChange={(e) =>
              setQuiz({ ...quiz, description: e.target.value })
            }
          />

          {quiz.questions.map((question, index) => (
            <div
              key={index}
              className="ai-question-card"
              style={styles.questionCard}
            >
              <h4>Question {index + 1}</h4>

              <textarea
                style={styles.textarea}
                value={question.question}
                onChange={(e) =>
                  updateQuestion(index, e.target.value)
                }
              />

              {question.options.map((option, optionIndex) => (
                <div key={optionIndex} style={styles.optionRow}>
                  <input
                    type="radio"
                    name={`correct-${index}`}
                    checked={question.answer_index === optionIndex}
                    onChange={() =>
                      updateAnswer(index, optionIndex)
                    }
                  />

                  <input
                    style={styles.optionInput}
                    value={option}
                    onChange={(e) =>
                      updateOption(
                        index,
                        optionIndex,
                        e.target.value
                      )
                    }
                  />
                </div>
              ))}

              <p className="ai-quiz-hint" style={styles.hint}>
                Select the radio button beside the correct answer.
              </p>
            </div>
          ))}

          <button
            type="button"
            style={styles.saveButton}
            onClick={saveQuiz}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Quiz"}
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    background: "#ffffff",
    padding: "22px",
    borderRadius: "12px",
    marginBottom: "20px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
  },
  heading: {
    marginTop: 0,
    color: "#1e293b",
  },
  description: {
    color: "#64748b",
    marginBottom: "20px",
  },
  label: {
    display: "block",
    marginTop: "14px",
    marginBottom: "7px",
    fontWeight: "600",
    color: "#334155",
  },
  input: {
    width: "100%",
    padding: "11px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    boxSizing: "border-box",
  },
  textarea: {
    width: "100%",
    minHeight: "85px",
    padding: "11px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    boxSizing: "border-box",
    resize: "vertical",
  },
  generateButton: {
    marginTop: "18px",
    padding: "11px 18px",
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
  },
  saveButton: {
    marginTop: "18px",
    padding: "12px 20px",
    background: "#15803d",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
  },
  success: {
    color: "#15803d",
    marginTop: "15px",
  },
  error: {
    color: "#dc2626",
    marginTop: "15px",
  },
  preview: {
    marginTop: "25px",
    borderTop: "1px solid #e2e8f0",
    paddingTop: "15px",
  },
  questionCard: {
    marginTop: "18px",
    padding: "15px",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
  },
  optionRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginTop: "10px",
  },
  optionInput: {
    flex: 1,
    minWidth: 0,
    padding: "9px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
  },
  hint: {
    color: "#64748b",
    fontSize: "12px",
  },
};

export default AIQuizGenerator;
