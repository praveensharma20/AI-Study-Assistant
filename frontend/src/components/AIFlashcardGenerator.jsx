
import { useState } from "react";
import axios from "axios";

const API_URL = "http://127.0.0.1:5000";

function AIFlashcardGenerator({ onFlashcardsSaved }) {
  const [subject, setSubject] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [flashcardCount, setFlashcardCount] = useState(5);

  const [flashcards, setFlashcards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
  });

  const generateFlashcards = async () => {
    setError("");
    setMessage("");

    if (!subject.trim()) {
      setError("Please enter a subject or topic.");
      return;
    }

    try {
      setLoading(true);
      setFlashcards([]);

      const response = await axios.post(
        `${API_URL}/api/ai/generate-flashcards`,
        {
          subject: subject.trim(),
          source_text: sourceText.trim(),
          flashcard_count: Number(flashcardCount),
        },
        { headers: getHeaders() }
      );

      setFlashcards(response.data.flashcards || []);
      setMessage(
        "Flashcards generated successfully. Review them before saving."
      );
    } catch (err) {
      setError(
        err.response?.data?.msg ||
        err.response?.data?.message ||
        "Failed to generate flashcards. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const updateFlashcard = (index, field, value) => {
    setFlashcards((previous) =>
      previous.map((card, i) =>
        i === index ? { ...card, [field]: value } : card
      )
    );
  };

  const removeFlashcard = (index) => {
    setFlashcards((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const saveFlashcards = async () => {
    setError("");
    setMessage("");

    if (flashcards.length === 0) {
      setError("There are no flashcards to save.");
      return;
    }

    const invalidCard = flashcards.some(
      (card) => !card.question?.trim() || !card.answer?.trim()
    );

    if (invalidCard) {
      setError("Please fill in every question and answer before saving.");
      return;
    }

    try {
      setSaving(true);

      let savedCount = 0;
      const failedCards = [];

      for (const card of flashcards) {
        try {
          await axios.post(
            `${API_URL}/api/flashcards`,
            {
              subject: subject.trim(),
              question: card.question.trim(),
              answer: card.answer.trim(),
            },
            { headers: getHeaders() }
          );

          savedCount++;
        } catch (err) {
          failedCards.push(card);
        }
      }

      if (failedCards.length > 0) {
        setFlashcards(failedCards);
        setError(
          `${savedCount} flashcard(s) saved successfully. ${failedCards.length} failed. You can try saving the remaining cards again.`
        );
      } else {
        setFlashcards([]);
        setSourceText("");
        setMessage(`${savedCount} flashcard(s) saved successfully!`);
      }

      if (savedCount > 0 && onFlashcardsSaved) {
        onFlashcardsSaved();
      }
    } catch (err) {
      setError("Something went wrong while saving flashcards.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>AI Flashcard Generator</h2>

      <p style={styles.description}>
        Generate flashcards automatically using AI. Review and edit them
        before saving.
      </p>

      <div style={styles.field}>
        <label style={styles.label}>Subject / Topic</label>
        <input
          style={styles.input}
          type="text"
          placeholder="Example: Python Programming"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          disabled={loading || saving}
        />
      </div>

      <div style={styles.field}>
        <label style={styles.label}>Study Notes (Optional)</label>
        <textarea
          style={styles.textarea}
          placeholder="Paste your study notes here..."
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          maxLength={20000}
          disabled={loading || saving}
        />
        <small style={styles.hint}>
          Maximum 20,000 characters.
        </small>
      </div>

      <div style={styles.field}>
        <label style={styles.label}>Number of Flashcards</label>
        <select
          style={styles.input}
          value={flashcardCount}
          onChange={(e) => setFlashcardCount(Number(e.target.value))}
          disabled={loading || saving}
        >
          {[3, 5, 8, 10, 15, 20].map((count) => (
            <option key={count} value={count}>
              {count} Flashcards
            </option>
          ))}
        </select>
      </div>

      <button
        style={styles.generateButton}
        onClick={generateFlashcards}
        disabled={loading || saving}
      >
        {loading ? "Generating..." : "Generate Flashcards"}
      </button>

      {error && <p style={styles.error}>{error}</p>}
      {message && <p style={styles.success}>{message}</p>}

      {flashcards.length > 0 && (
        <div style={styles.previewSection}>
          <h3 style={styles.previewHeading}>
            Generated Flashcards ({flashcards.length})
          </h3>

          {flashcards.map((card, index) => (
            <div key={index} style={styles.card}>
              <div style={styles.cardHeader}>
                <strong>Flashcard {index + 1}</strong>

                <button
                  style={styles.removeButton}
                  onClick={() => removeFlashcard(index)}
                  disabled={saving}
                >
                  Remove
                </button>
              </div>

              <label style={styles.label}>Question</label>
              <textarea
                style={styles.cardTextarea}
                value={card.question}
                onChange={(e) =>
                  updateFlashcard(index, "question", e.target.value)
                }
                disabled={saving}
              />

              <label style={styles.label}>Answer</label>
              <textarea
                style={styles.cardTextarea}
                value={card.answer}
                onChange={(e) =>
                  updateFlashcard(index, "answer", e.target.value)
                }
                disabled={saving}
              />
            </div>
          ))}

          <button
            style={styles.saveButton}
            onClick={saveFlashcards}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Flashcards"}
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    background: "var(--surface)",
    color: "var(--text-primary)",
    padding: "22px",
    borderRadius: "12px",
    border: "1px solid var(--border-color)",
    marginBottom: "25px",
    boxShadow: "0 2px 8px var(--shadow-color)",
    transition: "background 0.25s ease, color 0.25s ease",
  },

  heading: {
    margin: "0 0 8px",
    color: "var(--text-primary)",
    fontSize: "21px",
  },

  description: {
    color: "var(--text-secondary)",
    fontSize: "14px",
    marginBottom: "20px",
  },

  field: {
    marginBottom: "16px",
  },

  label: {
    display: "block",
    fontWeight: "600",
    marginBottom: "7px",
    color: "var(--text-primary)",
    fontSize: "14px",
  },

  input: {
    width: "100%",
    padding: "11px",
    border: "1px solid var(--border-color)",
    borderRadius: "7px",
    fontSize: "14px",
    boxSizing: "border-box",
    background: "var(--input-bg)",
    color: "var(--text-primary)",
  },

  textarea: {
    width: "100%",
    minHeight: "120px",
    padding: "11px",
    border: "1px solid var(--border-color)",
    borderRadius: "7px",
    fontSize: "14px",
    resize: "vertical",
    boxSizing: "border-box",
    background: "var(--input-bg)",
    color: "var(--text-primary)",
  },

  hint: {
    color: "var(--text-secondary)",
    fontSize: "12px",
  },

  generateButton: {
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    padding: "11px 18px",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "600",
  },

  previewSection: {
    marginTop: "25px",
  },

  previewHeading: {
    color: "var(--text-primary)",
    marginBottom: "15px",
  },

  card: {
    border: "1px solid var(--border-color)",
    borderRadius: "9px",
    padding: "16px",
    marginBottom: "15px",
    background: "var(--surface-secondary)",
  },

  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "14px",
    color: "var(--text-primary)",
  },

  cardTextarea: {
    width: "100%",
    minHeight: "75px",
    padding: "10px",
    border: "1px solid var(--border-color)",
    borderRadius: "6px",
    marginBottom: "13px",
    fontSize: "14px",
    resize: "vertical",
    boxSizing: "border-box",
    background: "var(--input-bg)",
    color: "var(--text-primary)",
  },

  removeButton: {
    background: "#fee2e2",
    color: "#b91c1c",
    border: "none",
    padding: "7px 11px",
    borderRadius: "6px",
    cursor: "pointer",
  },

  saveButton: {
    background: "#16a34a",
    color: "#ffffff",
    border: "none",
    padding: "12px 20px",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "600",
  },

  error: {
    color: "#dc2626",
    marginTop: "12px",
    fontSize: "14px",
  },

  success: {
    color: "#15803d",
    marginTop: "12px",
    fontSize: "14px",
  },
};

export default AIFlashcardGenerator;
