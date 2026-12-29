import { useEffect, useRef, useState, type RefObject } from "react";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDownToLine, ArrowRight, Check, ImagePlus, LoaderCircle, LockKeyhole, RefreshCw, ShieldCheck, Sparkles, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateFaceReferenceImage } from "@/lib/face-reference.functions";
import { getImageValidationError, type FaceReferenceRole } from "@/lib/face-reference";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FaceFrame — Match your face to any reference" },
      { name: "description", content: "Create a portrait that follows your reference image while using your face." },
      { property: "og:title", content: "FaceFrame — Match your face to any reference" },
      { property: "og:description", content: "Create a portrait that follows your reference image while using your face." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [reference, setReference] = useState<File | null>(null);
  const [face, setFace] = useState<File | null>(null);
  const [referencePreview, setReferencePreview] = useState<string | null>(null);
  const [facePreview, setFacePreview] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [customInstructions, setCustomInstructions] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const referenceInput = useRef<HTMLInputElement>(null);
  const faceInput = useRef<HTMLInputElement>(null);
  const generate = useServerFn(generateFaceReferenceImage);
  const generation = useMutation({
    mutationFn: (data: FormData) => generate({ data }),
    onSuccess: (response) => {
      if ("image" in response) {
        setResult(response.image);
        setErrorMessage(null);
      } else {
        setErrorMessage(response.error);
      }
    },
    onError: () => setErrorMessage("We couldn't create your image. Your photos are still here—please try again."),
  });

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (!reference) {
      setReferencePreview(null);
      return;
    }
    const url = URL.createObjectURL(reference);
    setReferencePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [reference]);

  useEffect(() => {
    if (!face) {
      setFacePreview(null);
      return;
    }
    const url = URL.createObjectURL(face);
    setFacePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [face]);

  const handleFile = (role: FaceReferenceRole, file: File | undefined) => {
    if (!file) {
      if (role === "reference") setReference(null);
      else setFace(null);
      setResult(null);
      setErrorMessage(null);
      return;
    }
    const validationError = getImageValidationError(file, role);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }
    setErrorMessage(null);
    setResult(null);
    if (role === "reference") setReference(file);
    else setFace(file);
  };

  const handleGenerate = () => {
    if (!reference || !face) return;
    const data = new FormData();
    data.set("reference", reference);
    data.set("face", face);
    data.set("customInstructions", customInstructions);
    setErrorMessage(null);
    generation.mutate(data);
  };

  return (
    <main className="faceframe-shell min-h-screen bg-background text-foreground">
      {ready && <span data-testid="faceframe-ready" className="sr-only">FaceFrame is ready</span>}
      <header className="faceframe-topbar">
        <div className="faceframe-wordmark" aria-label="FaceFrame home">Face<span>Frame</span><i>.</i></div>
        <div className="faceframe-header-center"><span className="faceframe-live-dot" /> AI PORTRAIT STUDIO</div>
        <div className="faceframe-privacy"><LockKeyhole size={15} strokeWidth={1.8} /><span>Private by default</span></div>
      </header>

      <div className="faceframe-content">
        <section className="faceframe-intro">
          <div className="faceframe-eyebrow"><span>YOUR FACE, IN THE FRAME</span><span className="faceframe-eyebrow-line" /></div>
          <h1>Borrow a look.<br /><span>Keep it you.</span></h1>
          <p>Bring a photo you love and a clear photo of you. FaceFrame will recreate the scene with your face.</p>
        </section>

        <div className="faceframe-workspace">
          <section className="faceframe-controls" aria-label="Portrait setup">
            <div className="faceframe-section-heading">
              <span className="faceframe-step-number">01</span>
              <div><h2>Bring your images</h2><p>One sets the scene. One makes it yours.</p></div>
            </div>

            <UploadCard
              number="1"
              title="Reference image"
              description="The pose, outfit or scene to follow"
              preview={referencePreview}
              fileName={reference?.name ?? null}
              inputRef={referenceInput}
              onFile={(file) => handleFile("reference", file)}
            />
            <div className="faceframe-flow-arrow"><ArrowRight size={17} strokeWidth={1.6} /></div>
            <UploadCard
              number="2"
              title="Your face photo"
              description="A clear, front-facing photo works best"
              preview={facePreview}
              fileName={face?.name ?? null}
              inputRef={faceInput}
              onFile={(file) => handleFile("face", file)}
            />

            <label className="faceframe-prompt-label" htmlFor="extra-direction">A little more direction <span>OPTIONAL</span></label>
            <textarea
              id="extra-direction"
              className="faceframe-prompt"
              maxLength={500}
              placeholder="e.g. Keep the warm film look, but soften the shadows…"
              value={customInstructions}
              onChange={(event) => setCustomInstructions(event.target.value)}
              rows={3}
            />
            <div className="faceframe-prompt-count">{customInstructions.length} / 500</div>

            <Button
              className="faceframe-generate-button"
              onClick={handleGenerate}
              disabled={!reference || !face || generation.isPending}
              aria-label={generation.isPending ? "Creating your portrait" : "Create my portrait"}
            >
              {generation.isPending ? <><LoaderCircle className="animate-spin" size={17} /> Creating your portrait…</> : <><Sparkles size={17} /> Create my portrait <ArrowRight size={17} /></>}
            </Button>
            {errorMessage && <div className="faceframe-error" role="alert">{errorMessage}</div>}

            <div className="faceframe-note"><ShieldCheck size={16} /><span>Your uploads aren’t saved in an account gallery. Face matching can vary; exact likeness isn’t guaranteed.</span></div>
          </section>

          <section className="faceframe-preview-panel" aria-label="Portrait preview">
            <div className="faceframe-preview-top"><div><span className="faceframe-preview-kicker">THE FINISHING FRAME</span><h2>Your portrait</h2></div><span className="faceframe-output-tag"><Sparkles size={12} /> AI GENERATED</span></div>
            <div className={`faceframe-canvas${result ? " has-result" : ""}`}>
              {result ? (
                <img className="faceframe-result-image" src={result} alt="AI-generated portrait matching your reference image" />
              ) : generation.isPending ? (
                <div className="faceframe-generating" role="status"><div className="faceframe-generating-orbit"><span /><span /><span /></div><h3>Finding the likeness</h3><p>Matching your face to the scene.<br />This can take a little moment.</p></div>
              ) : (
                <div className="faceframe-empty-state">
                  <div className="faceframe-empty-art" aria-hidden="true"><div className="faceframe-empty-frame"><ImagePlus size={27} strokeWidth={1.25} /></div><span className="faceframe-empty-spark faceframe-spark-one">✳</span><span className="faceframe-empty-spark faceframe-spark-two">✧</span><span className="faceframe-empty-spark faceframe-spark-three">·</span></div>
                  <span className="faceframe-empty-overline">A NEW TAKE ON YOU</span>
                  <h3>It starts with<br />two images.</h3>
                  <p>Add your reference and face photo,<br />then your portrait will appear here.</p>
                </div>
              )}
            </div>
            <div className="faceframe-preview-footer">
              <div className="faceframe-preview-caption"><span className="faceframe-footer-mark">{result ? <Check size={13} /> : <Sparkles size={13} />}</span><span>{result ? "Your portrait is ready" : "Your scene. Your face. One frame."}</span></div>
              {result && <div className="faceframe-result-actions"><a className="faceframe-download" href={result} download="faceframe-portrait.png"><ArrowDownToLine size={15} /> Download</a><button type="button" className="faceframe-reset" onClick={() => { setResult(null); generation.reset(); }} aria-label="Create another portrait"><RefreshCw size={15} /></button></div>}
            </div>
          </section>
        </div>

        <footer className="faceframe-bottomline"><span>MADE TO KEEP THE MOMENT, CHANGE THE FACE.</span><span>FACEFRAME <i>®</i></span></footer>
      </div>
    </main>
  );
}

type UploadCardProps = {
  number: string;
  title: string;
  description: string;
  preview: string | null;
  fileName: string | null;
  inputRef: RefObject<HTMLInputElement | null>;
  onFile: (file: File | undefined) => void;
};

function UploadCard({ number, title, description, preview, fileName, inputRef, onFile }: UploadCardProps) {
  const inputId = `faceframe-upload-${number}`;

  return (
    <div className={`faceframe-upload-card${preview ? " is-uploaded" : ""}`}>
      <div className="faceframe-upload-number">{preview ? <Check size={13} /> : number}</div>
      {preview ? <img className="faceframe-upload-thumb" src={preview} alt={`${title} preview`} /> : <div className="faceframe-upload-placeholder"><Upload size={19} strokeWidth={1.5} /></div>}
      <div className="faceframe-upload-copy"><label htmlFor={inputId}>{title}</label><span>{fileName ?? description}</span></div>
      <input
        ref={inputRef}
        id={inputId}
        className="sr-only"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={`${title} file`}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          onFile(file);
          event.currentTarget.value = "";
        }}
      />
      <Button variant="ghost" size="icon" className="faceframe-upload-action" onClick={() => inputRef.current?.click()} aria-label={preview ? `Replace ${title.toLowerCase()}` : `Add ${title.toLowerCase()}`}>
        {preview ? <RefreshCw size={15} /> : <ImagePlus size={17} />}
      </Button>
      {preview && <button className="faceframe-remove-upload" type="button" aria-label={`Remove ${title.toLowerCase()}`} onClick={() => onFile(undefined)}><X size={14} /></button>}
    </div>
  );
}
