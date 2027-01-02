// UploadPage.tsx

"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

import { extractTextFromFile } from "../utils/fileProcessing";
import ReactMarkdown from "react-markdown";

const PdfReaderClient = dynamic(
  () => import("@/app/components/PdfReaderClient"),
  { ssr: false },
);

interface GeneratedContent {
  coverLetter: string;
  revisedResume: string;
}

const sampleCV =
  "Alex Rivera\nalex.rivera@example.invalid · Brisbane, Australia\n\nProduct Manager · Orchard Lane Retail · 2022–2025\nLed a checkout team of six engineers and a designer. Interviewed 24 shoppers about payment friction and tested a shorter checkout. Increased completed orders by 18% over two quarters.\nBuilt a weekly SQL dashboard to track conversion, refunds and repeat orders.\n\nAssociate Product Manager · Creekside Goods · 2020–2022\nWorked with customer support to redesign order tracking. Reduced delivery enquiries by 12% in six months.\n\nSkills\nSQL, customer interviews, A/B testing, product analytics and roadmapping";
function sampleFile() {
  return new File([sampleCV], "Alex-Rivera-CV.txt", { type: "text/plain" });
}

export default function UploadPage() {
  const [dragActive, setDragActive] = useState({ resume: false });
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatedContent, setGeneratedContent] =
    useState<GeneratedContent | null>(null);

  const [tab, setTab] = useState(0);
  function loadSample() {
    setResumeFile(sampleFile());
    setResumeText(sampleCV);
    setError(null);
    if (!jobDescription.trim())
      setJobDescription(
        "Product Manager, online retail. Lead a cross-functional team to improve checkout conversion. Use customer interviews, SQL and controlled experiments to identify friction and measure results. Work with support and design to improve the post-purchase experience.",
      );
  }
  const handleReset = () => {
    setResumeFile(null);
    setResumeText("");
    setJobDescription("");
    setError(null);
    setGeneratedContent(null);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive({ resume: true });
    } else if (e.type === "dragleave") {
      setDragActive({ resume: false });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive({ resume: false });
    setError(null);

    if (e.dataTransfer.files?.[0]) {
      const file = e.dataTransfer.files[0];
      if (validateFileType(file)) {
        setResumeFile(file);
        setResumeText("");
      } else {
        setError("Please upload a PDF, DOCX, or TXT file.");
      }
    }
  };

  const validateFileType = (file: File) => {
    const validTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ];
    return validTypes.includes(file.type);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (file && validateFileType(file)) {
      setResumeFile(file);
      setResumeText("");
    } else {
      setError("Please upload a PDF, DOCX, or TXT file.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsProcessing(true);
    setGeneratedContent(null);

    try {
      if (!resumeFile || !jobDescription.trim()) {
        throw new Error("Please provide both a resume and job description.");
      }

      const text =
        resumeFile.type === "application/pdf"
          ? resumeText
          : await extractTextFromFile(resumeFile);
      if (!text.trim())
        throw new Error(
          "No readable text yet. Wait for extraction or use a text file.",
        );

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText: text,
          jobDescriptionText: jobDescription,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate content");
      }

      const data = await response.json();
      setResumeText(text);
      setTab(0);
      setGeneratedContent(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const uploadBox = (
    <div className="w-full">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Your CV
      </label>
      <div
        className={`relative border-2 border-dashed rounded-sm focus-within:ring-2 p-8 transition-all duration-200 ${
          dragActive.resume
            ? "border-teal-500 bg-teal-50"
            : resumeFile
              ? "border-teal-500 bg-teal-50/50"
              : "border-gray-300 hover:border-teal-400 hover:bg-gray-50"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          key={resumeFile?.name ?? "empty"}
          disabled={isProcessing}
          aria-label="Upload CV"
          type="file"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={handleChange}
          accept=".pdf,.doc,.docx,.txt"
        />
        <div className="text-center">
          <div className="text-gray-600">
            {resumeFile ? (
              <span className="text-teal-600 font-medium">
                {resumeFile.name}
              </span>
            ) : (
              <>
                <span className="font-medium">Drop your file here</span>
                <span className="text-gray-500"> or click to upload</span>
              </>
            )}
          </div>
          <p className="mt-2 text-sm text-gray-500">
            Supports PDF, DOCX, and TXT files
          </p>
        </div>
      </div>

      {resumeFile?.type === "application/pdf" && (
        <PdfReaderClient
          file={resumeFile}
          onTextExtracted={setResumeText}
          onError={(error) => setError(error.message)}
        />
      )}
    </div>
  );

  return (
    <main className="studio">
      <header>
        <b>VitaeAI</b>
        <span>Application editor</span>
      </header>
      {generatedContent ? (
        <>
          <div className="tools">
            <h1>Review your draft</h1>
            <button onClick={handleReset}>Start over</button>
          </div>
          <nav>
            {[
              "Cover letter",
              "CV feedback",
              "Original CV",
              "Job description",
            ].map((l, i) => (
              <button
                key={i}
                aria-pressed={tab === i}
                onClick={() => setTab(i)}
              >
                {l}
              </button>
            ))}
          </nav>
          <div className="spread">
            <article>
              <h2>
                {
                  [
                    "Cover letter",
                    "CV feedback",
                    "Original CV",
                    "Job description",
                  ][tab]
                }
              </h2>
              {tab < 2 ? (
                <ReactMarkdown>
                  {tab === 0
                    ? generatedContent.coverLetter
                    : generatedContent.revisedResume.split(
                        "[START CV FEEDBACK]",
                      )[1] || generatedContent.revisedResume}
                </ReactMarkdown>
              ) : (
                <p className="whitespace-pre-wrap">
                  {tab === 2 ? resumeText : jobDescription}
                </p>
              )}
            </article>
            <aside>
              <h2>{tab === 2 ? "Job description" : "Original CV"}</h2>
              <p className="whitespace-pre-wrap">
                {tab === 2 ? jobDescription : resumeText}
              </p>
            </aside>
          </div>
        </>
      ) : (
        <>
          <h1>Prepare an application</h1>
          <form onSubmit={handleSubmit}>
            <div className="spread">
              <article>
                <h2>01 &nbsp; Source document</h2>
                {!resumeFile && (
                  <button type="button" className="tryCV" onClick={loadSample}>
                    Use sample CV
                  </button>
                )}
                {uploadBox}
                {resumeText === sampleCV && (
                  <details>
                    <summary>Read sample CV</summary>
                    <p className="whitespace-pre-wrap">{sampleCV}</p>
                  </details>
                )}
                <p>Processing sends the CV and role to an AI service.</p>
              </article>
              <article>
                <h2>02 &nbsp; Target role</h2>
                <label htmlFor="jobDescription">Job description</label>
                <textarea
                  id="jobDescription"
                  rows={8}
                  required
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the role and requirements here…"
                />
              </article>
            </div>
            {error && <p role="alert">{error}</p>}
            <div className="tools">
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleReset}
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={isProcessing || !resumeFile || !jobDescription.trim()}
              >
                {isProcessing ? "Preparing draft…" : "Process documents →"}
              </button>
            </div>
          </form>
        </>
      )}
    </main>
  );
}
