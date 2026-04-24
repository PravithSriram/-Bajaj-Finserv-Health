"use client";

import { useState } from "react";

const API_URL = "http://localhost:3000/bfhl";

function buildSummaryFromHierarchies(hierarchies) {
  if (!Array.isArray(hierarchies)) {
    return {
      total_trees: 0,
      total_cycles: 0,
      largest_tree_root: null,
    };
  }

  const nonCyclic = hierarchies.filter((item) => !item.has_cycle);
  const cyclic = hierarchies.filter((item) => item.has_cycle);

  let best = null;
  for (const item of nonCyclic) {
    const currentDepth = Number(item.depth) || 0;
    if (
      best === null ||
      currentDepth > best.depth ||
      (currentDepth === best.depth && String(item.root) < String(best.root))
    ) {
      best = { root: item.root, depth: currentDepth };
    }
  }

  return {
    total_trees: nonCyclic.length,
    total_cycles: cyclic.length,
    largest_tree_root: best ? best.root : null,
  };
}

export default function Page() {
  const [input, setInput] = useState("");
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Convert textarea text into an edge array, one edge per non-empty line.
      const data = input
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      const payload = { data };
      console.log("[BFHL] POST URL:", API_URL);
      console.log("[BFHL] Request payload:", payload);

      if (data.length === 0) {
        throw new Error("Please enter at least one edge (example: A->B)");
      }

      const apiResponse = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const rawBody = await apiResponse.text();
      console.log("[BFHL] Response status:", apiResponse.status);
      console.log("[BFHL] Raw response body:", rawBody);

      let json;
      try {
        json = JSON.parse(rawBody);
      } catch {
        throw new Error("API returned non-JSON response");
      }

      if (!apiResponse.ok) {
        throw new Error(
          `Request failed with status ${apiResponse.status}: ${rawBody}`
        );
      }

      // Keep backend summary when present, otherwise derive one from hierarchies.
      const normalizedResponse = {
        ...json,
        summary: json.summary ?? buildSummaryFromHierarchies(json.hierarchies),
      };

      console.log("[BFHL] Parsed response object:", normalizedResponse);
      setResponse(normalizedResponse);
    } catch (requestError) {
      setResponse(null);
      setError(
        `Unable to connect to API at ${API_URL}. ${requestError.message}`
      );
    } finally {
      setLoading(false);
    }
  };

  const hasResponse = Boolean(response);
  const hasSummary = Boolean(response?.summary);
  const hasHierarchies =
    Array.isArray(response?.hierarchies) && response.hierarchies.length > 0;
  const hasInvalidEntries =
    Array.isArray(response?.invalid_entries) &&
    response.invalid_entries.length > 0;
  const hasDuplicateEdges =
    Array.isArray(response?.duplicate_edges) && response.duplicate_edges.length > 0;

  return (
    <main className="page">
      <section className="card">
        <h1>Hierarchy Builder</h1>
        <p className="subtitle">
          Enter one edge per line (example: A-&gt;B), then submit to build hierarchy
          output from your Express backend.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="edges">Input Edges</label>
          <textarea
            id="edges"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={"A->B\nB->C\nC->D"}
          />

          <div className="actions">
            <button type="submit" disabled={loading}>
              {loading ? "Loading..." : "Submit"}
            </button>
          </div>
        </form>

        {error && <p className="error">{error}</p>}

        {hasResponse && (
          <section className="results">
            {hasSummary && (
              <article className="resultCard">
                <h2>Summary</h2>
                <pre>{JSON.stringify(response.summary, null, 2)}</pre>
              </article>
            )}

            {hasHierarchies && (
              <article className="resultCard">
                <h2>Hierarchies</h2>
                <pre>{JSON.stringify(response.hierarchies, null, 2)}</pre>
              </article>
            )}

            {hasInvalidEntries && (
              <article className="resultCard">
                <h2>Invalid Entries</h2>
                <pre>{JSON.stringify(response.invalid_entries, null, 2)}</pre>
              </article>
            )}

            {hasDuplicateEdges && (
              <article className="resultCard">
                <h2>Duplicate Edges</h2>
                <pre>{JSON.stringify(response.duplicate_edges, null, 2)}</pre>
              </article>
            )}
          </section>
        )}
      </section>

      <style jsx>{`
        .page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          background: #f3f4f6;
          color: #111827;
          font-family: "Segoe UI", "Calibri", sans-serif;
        }

        .card {
          width: min(920px, 100%);
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 14px;
          padding: 24px;
          box-shadow: 0 12px 28px rgba(17, 24, 39, 0.08);
        }

        h1 {
          margin: 0 0 8px;
          font-size: 1.8rem;
        }

        .subtitle {
          margin: 0 0 18px;
          color: #4b5563;
          line-height: 1.5;
        }

        label {
          font-weight: 600;
          margin-bottom: 8px;
          display: block;
        }

        textarea {
          width: 100%;
          min-height: 170px;
          border: 1px solid #d1d5db;
          border-radius: 10px;
          padding: 12px;
          resize: vertical;
          font-family: Consolas, Monaco, monospace;
          font-size: 0.94rem;
          line-height: 1.45;
        }

        .actions {
          margin-top: 12px;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        button {
          border: none;
          border-radius: 10px;
          background: #111827;
          color: #ffffff;
          padding: 10px 16px;
          font-size: 0.95rem;
          font-weight: 600;
          cursor: pointer;
          transition: background-color 0.2s ease;
        }

        button:hover:not(:disabled) {
          background: #1f2937;
        }

        button:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .error {
          margin-top: 14px;
          color: #b91c1c;
          background: #fef2f2;
          border: 1px solid #fecaca;
          border-radius: 10px;
          padding: 10px 12px;
        }

        .results {
          margin-top: 20px;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .resultCard {
          border: 1px solid #e5e7eb;
          border-radius: 10px;
          background: #fafafa;
          padding: 12px;
        }

        h2 {
          margin: 0 0 8px;
          font-size: 1.05rem;
        }

        pre {
          margin: 0;
          white-space: pre-wrap;
          word-break: break-word;
          font-family: Consolas, Monaco, monospace;
          font-size: 0.84rem;
          line-height: 1.45;
        }

        @media (max-width: 860px) {
          .results {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </main>
  );
}
