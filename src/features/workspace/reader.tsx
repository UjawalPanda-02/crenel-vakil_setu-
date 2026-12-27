import { useState, useRef, useEffect, type PointerEvent } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Scan,
  BookmarkPlus,
  X,
} from "lucide-react";
import { openPDF } from "./pdf";
import { type Version, type Mark, type Bounds, id } from "./model";

type Point = { x: number; y: number };
function position(e: PointerEvent<HTMLDivElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  return {
    x: clamp((e.clientX - rect.left) / rect.width),
    y: clamp((e.clientY - rect.top) / rect.height),
  };
}
function rectangle(a: Point, b: Point): Bounds {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  };
}
function Highlight({ area }: { area: Bounds }) {
  return (
    <span
      className="ws-highlight"
      style={{
        left: area.x * 100 + "%",
        top: area.y * 100 + "%",
        width: area.width * 100 + "%",
        height: area.height * 100 + "%",
      }}
    />
  );
}
function Sheet({
  pdf,
  page,
  zoom,
  marks,
  drawing,
  mark,
}: {
  pdf: PDFDocumentProxy;
  page: number;
  zoom: number;
  marks: Mark[];
  drawing: boolean;
  mark: (area: Bounds) => void;
}) {
  const surface = useRef<HTMLDivElement>(null);
  const start = useRef<Point | null>(null);
  const [draft, setDraft] = useState<Bounds>();
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  useEffect(() => {
    let cancelled = false;
    let rendering: RenderTask | undefined;
    async function render() {
      const sheet = await pdf.getPage(page);
      if (cancelled) return;
      const natural = sheet.getViewport({ scale: 1 });
      const scale = Math.min(2400 / natural.width, 3400 / natural.height);
      const viewport = sheet.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.setAttribute("aria-label", "PDF page " + page);
      canvas.setAttribute("role", "img");
      rendering = sheet.render({ canvas, viewport });
      await rendering.promise;
      if (cancelled) return;
      surface.current?.replaceChildren(canvas);
      setStatus("ready");
    }
    render().catch(() => {
      if (!cancelled) setStatus("failed");
    });
    return () => {
      cancelled = true;
      rendering?.cancel();
    };
  }, [pdf, page]);
  return (
    <div
      className="ws-scroll"
      tabIndex={0}
      role="region"
      aria-label="PDF page viewer"
    >
      {status !== "ready" && (
        <p role="status">
          {status === "failed"
            ? "This page cannot be rendered. Try another page or document."
            : "Rendering page…"}
        </p>
      )}
      <div
        style={{ width: zoom + "%", maxWidth: zoom * 9 + "px" }}
        className="ws-page"
        data-drawing={drawing}
        onPointerDown={(e) => {
          if (!drawing || !e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = position(e);
        }}
        onPointerMove={(e) => {
          if (start.current && e.isPrimary)
            setDraft(rectangle(start.current, position(e)));
        }}
        onPointerCancel={() => {
          start.current = null;
          setDraft(undefined);
        }}
        onPointerUp={(e) => {
          if (!start.current || !e.isPrimary) return;
          const area = rectangle(start.current, position(e));
          start.current = null;
          setDraft(undefined);
          if (area.width > 0.005 && area.height > 0.005) mark(area);
        }}
      >
        <div ref={surface} />
        {marks.map(
          (m) =>
            m.page === page &&
            m.bounds && <Highlight key={m.id} area={m.bounds} />,
        )}
        {draft && <Highlight area={draft} />}
      </div>
    </div>
  );
}

export function Reader({
  version,
  updateMarks,
  initialPage = 1,
}: {
  version: Version;
  initialPage?: number;
  updateMarks?: (marks: Mark[]) => void;
}) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [failure, setFailure] = useState(false);
  const [page, setPage] = useState(initialPage);
  const [zoom, setZoom] = useState(100);
  const [drawing, setDrawing] = useState(false);
  const { file, marks, pages } = version;
  useEffect(() => {
    let disposed = false;
    let task: Awaited<ReturnType<typeof openPDF>> | undefined;
    async function load() {
      task = await openPDF(file);
      if (disposed) {
        await task.destroy();
        return;
      }
      const loaded = await task.promise;
      if (!disposed) setPdf(loaded);
    }
    load().catch(() => {
      if (!disposed) setFailure(true);
    });
    return () => {
      disposed = true;
      void task?.destroy();
    };
  }, [file]);
  function mark(bounds?: Bounds) {
    updateMarks?.([...marks, { id: id(), page, bounds }]);
    setDrawing(false);
  }
  if (failure)
    return (
      <p role="alert">
        Unable to load the PDF. Return to the document library and try again.
      </p>
    );
  if (!pdf) return <p role="status">Opening PDF…</p>;
  return (
    <section className="ws-card ws-reader" aria-label="PDF reader">
      <div className="ws-commands">
        <div>
          <button
            disabled={page === 1}
            aria-label="Previous page"
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <input
            key={page}
            aria-label="Page number"
            type="number"
            defaultValue={page}
            min={1}
            max={pages}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            onBlur={(e) => {
              const n = e.target.valueAsNumber;
              if (Number.isInteger(n) && n >= 1 && n <= pages) setPage(n);
              else e.target.value = String(page);
            }}
          />{" "}
          of {pages}
          <button
            aria-label="Next page"
            disabled={page === pages}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <div>
          <button
            aria-label="Zoom out"
            disabled={zoom === 50}
            onClick={() => setZoom(zoom - 25)}
          >
            <Minus size={16} />
          </button>
          <button
            aria-label={zoom + "% · Fit page width"}
            onClick={() => setZoom(100)}
          >
            {zoom}%
          </button>
          <button
            aria-label="Zoom in"
            disabled={zoom === 300}
            onClick={() => setZoom(zoom + 25)}
          >
            <Plus size={16} />
          </button>
        </div>
        {updateMarks && (
          <>
            {" "}
            <button
              onClick={() => mark()}
              disabled={marks.some((m) => m.page === page && !m.bounds)}
            >
              <BookmarkPlus size={17} />
              Mark page
            </button>
            <button aria-pressed={drawing} onClick={() => setDrawing(!drawing)}>
              <Scan size={17} />
              Select area
            </button>
          </>
        )}
      </div>
      {drawing && (
        <p className="ws-notice" role="status">
          Drag across the page to mark a region. Toggle Select area off to
          scroll.
        </p>
      )}
      <Sheet
        key={page}
        pdf={pdf}
        page={page}
        zoom={zoom}
        marks={marks}
        drawing={drawing}
        mark={mark}
      />
      {updateMarks && (
        <div className="ws-pad">
          <strong>Selections · {marks.length}</strong>
          <div className="ws-chips">
            {marks.map((m, i) => (
              <div key={m.id}>
                <button onClick={() => setPage(m.page)}>
                  {m.bounds ? "Area" : "Page"} {i + 1} · p. {m.page}
                </button>
                <button
                  aria-label={"Remove selection " + (i + 1)}
                  onClick={() =>
                    updateMarks(marks.filter((item) => item.id !== m.id))
                  }
                >
                  <X size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
