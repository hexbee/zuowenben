import React, { useState, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { GoogleGenAI } from "@google/genai";

// --- Configuration Constants ---
const COLS = 20; // Cells per row
const ROWS = 20; // Rows per page
const CELLS_PER_PAGE = COLS * ROWS;

// Standard Chinese punctuation that shouldn't appear at the start of a line
const NO_START_CHARS = new Set([
  "，",
  "。",
  "？",
  "！",
  "：",
  "；",
  "、",
  "”",
  "’",
  "）",
  "》",
  "…",
  ",",
  ".",
  "?",
  "!",
  ":",
  ";",
  ")",
  "}",
  "]",
  ">",
]);

// --- Helper Components ---

type GridType = "tianzi" | "fang";

interface CellData {
  char: string;
  extra?: string; // For hanging punctuation
}

interface TianZiGeCellProps {
  data: CellData;
  color?: string;
  textColor?: string;
  noRightBorder?: boolean;
  showGuides?: boolean;
}

// A single Tian Zi Ge cell
const TianZiGeCell: React.FC<TianZiGeCellProps> = ({
  data,
  color = "#e74c3c",
  textColor = "#000",
  noRightBorder = false,
  showGuides = true,
}) => {
  const borderStyle = `1px solid ${color}`;

  return (
    <div
      style={{
        width: "100%",
        aspectRatio: "1/1",
        boxSizing: "border-box",
        // Explicitly define borders to avoid 'border' shorthand overriding issues causing double-width lines
        borderTop: borderStyle,
        borderBottom: borderStyle,
        borderLeft: borderStyle,
        borderRight: noRightBorder ? "none" : borderStyle,
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "24px", // Increased font size
        fontFamily: '"KaiTi", "STKaiti", "楷体", "SimKai", serif',
        color: textColor,
        fontWeight: "normal",
        backgroundColor: "transparent",
        lineHeight: "1",
        overflow: "visible", // Allow extra punctuation to overflow
      }}
    >
      {showGuides && (
        <>
          {/* Horizontal dashed line */}
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: 0,
              right: 0,
              height: "1px",
              borderTop: `1px dashed ${color}`,
              opacity: 0.6,
              pointerEvents: "none",
            }}
          />
          {/* Vertical dashed line */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 0,
              bottom: 0,
              width: "1px",
              borderLeft: `1px dashed ${color}`,
              opacity: 0.6,
              pointerEvents: "none",
            }}
          />
        </>
      )}
      {/* The Character */}
      <span style={{ zIndex: 1, position: "relative", top: "-1px" }}>
        {data.char}
      </span>

      {/* Hanging Punctuation */}
      {data.extra && (
        <span
          style={{
            position: "absolute",
            left: "100%", // Position to the right of the cell
            top: 0,
            bottom: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "50%", // Allow some space
            fontSize: "inherit",
            fontFamily: "inherit",
            color: textColor, // Use text color, not grid color
            zIndex: 1,
            pointerEvents: "none",
            marginLeft: "-2px", // Slight optical adjustment
          }}
        >
          {data.extra}
        </span>
      )}
    </div>
  );
};

interface HeaderInfo {
  schoolClass: string;
  name: string;
  studentId: string;
}

interface A4PageProps {
  cells: CellData[];
  pageNumber: number;
  color: string;
  textColor: string;
  headerInfo: HeaderInfo;
  gridType: GridType;
  isLastPage: boolean;
}

// A Printable A4 Page
const A4Page: React.FC<A4PageProps> = ({
  cells,
  pageNumber,
  color,
  textColor,
  headerInfo,
  gridType,
  isLastPage,
}) => {
  // Pad the cells to fill the page if it's the last page
  const displayCells = [...cells];
  while (displayCells.length < CELLS_PER_PAGE) {
    displayCells.push({ char: "" });
  }

  return (
    <div
      className="printable-page"
      style={{
        width: "210mm",
        height: "297mm", // A4 height
        padding: "20mm",
        backgroundColor: "white",
        boxShadow:
          "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
        margin: "0 auto 2rem auto",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        boxSizing: "border-box",
        pageBreakAfter: isLastPage ? "auto" : "always",
      }}
    >
      {/* Header Info - Only on Page 1 */}
      {pageNumber === 1 && (
        <>
          {/* Big Top Title */}
          <div
            style={{
              textAlign: "center",
              fontFamily: '"KaiTi", "STKaiti", "楷体", serif',
              fontSize: "32px",
              fontWeight: "normal", // Removed bold
              color: color, // Uses grid color
              marginBottom: "6mm",
              letterSpacing: "12px", // Increased spacing
            }}
          >
            语文作文本
          </div>

          {/* Student Info Fields */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              width: "100%",
              marginBottom: "4mm", // Moved closer to the grid
              fontFamily: '"KaiTi", "STKaiti", "楷体", serif',
              fontSize: "16px",
              color: color, // Labels use grid color
              lineHeight: "1.5",
            }}
          >
            <div style={{ display: "flex", alignItems: "baseline" }}>
              <span>班级：</span>
              <span
                style={{
                  minWidth: "60px",
                  borderBottom: `1px solid ${color}`,
                  textAlign: "center",
                  color: textColor,
                }}
              >
                {headerInfo.schoolClass ||
                  "\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0"}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "baseline" }}>
              <span>姓名：</span>
              <span
                style={{
                  minWidth: "80px",
                  borderBottom: `1px solid ${color}`,
                  textAlign: "center",
                  color: textColor,
                }}
              >
                {headerInfo.name ||
                  "\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0"}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "baseline" }}>
              <span>学号：</span>
              <span
                style={{
                  minWidth: "60px",
                  borderBottom: `1px solid ${color}`,
                  textAlign: "center",
                  color: textColor,
                }}
              >
                {headerInfo.studentId ||
                  "\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0"}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "baseline" }}>
              <span>分数：</span>
              <span
                style={{ minWidth: "50px", borderBottom: `1px solid ${color}` }}
              >
                {"\u00A0"}
              </span>
            </div>
          </div>
        </>
      )}

      {/* Grid Container with Outer Border */}
      <div
        style={{
          border: `1px solid ${color}`, // Outer border matched to 1px
          padding: "3mm", // Padding matches rowGap
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${COLS}, 1fr)`,
            rowGap: "3mm", // Increased gap (approx 1/3 of cell height)
            columnGap: "0",
            alignContent: "start",
            width: "100%",
          }}
        >
          {displayCells.map((cellData, idx) => {
            const isLastInRow = (idx + 1) % COLS === 0;
            return (
              <TianZiGeCell
                key={idx}
                data={cellData}
                color={color}
                textColor={textColor}
                noRightBorder={!isLastInRow}
                showGuides={gridType === "tianzi"}
              />
            );
          })}
        </div>
      </div>

      <div
        className="no-print"
        style={{
          textAlign: "center",
          marginTop: "auto", // Push footer to bottom
          fontSize: "12px",
          color: "#999",
          fontFamily: "sans-serif",
        }}
      >
        - {pageNumber} -
      </div>
    </div>
  );
};

// --- Main Application ---

const App = () => {
  // Student Info
  const [schoolClass, setSchoolClass] = useState("");
  const [name, setName] = useState("");
  const [studentId, setStudentId] = useState("");

  // Content
  const [title, setTitle] = useState("我的假期");
  const [content, setContent] = useState(
    "今天是一个阳光明媚的日子。我和家人一起去了公园玩耍。公园里有很多人，有的在放风筝，有的在野餐，还有的在跑步。\n我觉得今天过得非常有意义，因为我看到了很多美丽的风景，也感受到了大自然的美好。希望下次还能再来这里玩！",
  );

  // Style
  const [gridColor, setGridColor] = useState("#e74c3c"); // Red
  const [textColor, setTextColor] = useState("#2c3e50"); // Dark Blue/Black
  const [gridType, setGridType] = useState<GridType>("tianzi");

  // Logic to process text into grid cells
  const pages = useMemo(() => {
    const processedCells: CellData[] = [];

    // Helper to add a cell safely with hanging punctuation logic
    const addCell = (char: string) => {
      const currentIdx = processedCells.length;
      // Check if we are physically at the start of a new line in the grid
      const isStartOfLine = currentIdx > 0 && currentIdx % COLS === 0;
      const isPunctuation = NO_START_CHARS.has(char);

      if (isStartOfLine && isPunctuation) {
        // Hang it on the previous cell
        const lastIndex = processedCells.length - 1;
        const lastCell = processedCells[lastIndex];

        // Modify the previous cell to include this punctuation
        // We do NOT add a new cell for this character
        processedCells[lastIndex] = {
          ...lastCell,
          extra: (lastCell.extra || "") + char,
        };
      } else {
        // Normal case: add a new cell
        processedCells.push({ char });
      }
    };

    // 1. Title Processing
    const titleChars = title.trim().split("");
    if (titleChars.length > 0) {
      const titleLen = titleChars.length;
      if (titleLen <= COLS) {
        // Center alignment
        const paddingLeft = Math.floor((COLS - titleLen) / 2);
        const paddingRight = COLS - titleLen - paddingLeft;

        for (let i = 0; i < paddingLeft; i++) processedCells.push({ char: "" });
        titleChars.forEach((c) => processedCells.push({ char: c }));
        for (let i = 0; i < paddingRight; i++)
          processedCells.push({ char: "" });
      } else {
        // Long title - just push chars sequentially
        titleChars.forEach((c) => processedCells.push({ char: c }));
      }
    }

    // Ensure body starts on a new line (pad the title line if needed)
    while (processedCells.length % COLS !== 0) {
      processedCells.push({ char: "" });
    }

    // 2. Body Processing (Paragraphs)
    const paragraphs = content.split("\n");
    paragraphs.forEach((para) => {
      // Ensure new paragraph starts on a new line
      // We use a while loop here because processedCells.length is dynamic
      while (processedCells.length % COLS !== 0) {
        processedCells.push({ char: "" });
      }

      if (para.trim() === "") return; // Skip empty paragraphs

      // Add 2 spaces indentation
      processedCells.push({ char: "" });
      processedCells.push({ char: "" });

      const chars = para.split("");
      for (const char of chars) {
        addCell(char);
      }
    });

    // 3. Pagination Chunking
    const pagesArray: CellData[][] = [];
    for (let i = 0; i < processedCells.length; i += CELLS_PER_PAGE) {
      pagesArray.push(processedCells.slice(i, i + CELLS_PER_PAGE));
    }

    if (pagesArray.length === 0) {
      pagesArray.push([]);
    }

    return pagesArray;
  }, [title, content]);

  const handlePrint = () => {
    window.print();
  };

  const ColorButton = ({
    color,
    selected,
    onClick,
    label,
  }: {
    color: string;
    selected: boolean;
    onClick: () => void;
    label?: string;
  }) => (
    <button
      onClick={onClick}
      title={label}
      style={{
        width: "28px",
        height: "28px",
        background: color,
        border: selected ? "2px solid #333" : "1px solid #ddd",
        borderRadius: "50%",
        cursor: "pointer",
        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
      }}
    />
  );

  return (
    <div style={{ display: "flex", minHeight: "100vh", flexDirection: "row" }}>
      {/* Sidebar Controls - Hidden on Print */}
      <div
        className="no-print"
        style={{
          width: "600px",
          backgroundColor: "#fff",
          borderRight: "1px solid #ddd",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
          overflowY: "auto",
          height: "100vh",
          position: "fixed",
          left: 0,
          top: 0,
          zIndex: 10,
        }}
      >
        <h2 style={{ margin: "0 0 10px 0", color: "#333" }}>
          📝 作文本字帖生成器
        </h2>

        {/* Student Info Section */}
        <div style={{ borderBottom: "1px solid #eee", paddingBottom: "15px" }}>
          <h4 style={{ margin: "0 0 10px 0", color: "#555" }}>学生信息</h4>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  color: "#777",
                  marginBottom: "4px",
                }}
              >
                班级
              </label>
              <input
                type="text"
                value={schoolClass}
                onChange={(e) => setSchoolClass(e.target.value)}
                style={{
                  width: "100%",
                  padding: "6px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                }}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  color: "#777",
                  marginBottom: "4px",
                }}
              >
                姓名
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  width: "100%",
                  padding: "6px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                }}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  color: "#777",
                  marginBottom: "4px",
                }}
              >
                学号
              </label>
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "6px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                }}
              />
            </div>
          </div>
        </div>

        <div>
          <label
            style={{
              display: "block",
              marginBottom: "8px",
              fontWeight: "bold",
              color: "#555",
            }}
          >
            作文标题
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="请输入标题"
            style={{
              width: "100%",
              padding: "10px",
              border: "1px solid #ddd",
              borderRadius: "4px",
              fontSize: "16px",
            }}
          />
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <label
            style={{
              display: "block",
              marginBottom: "8px",
              fontWeight: "bold",
              color: "#555",
            }}
          >
            正文内容
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="在此输入段落。回车键开始新的一段（自动空两格）。"
            style={{
              flex: 1,
              width: "100%",
              padding: "10px",
              border: "1px solid #ddd",
              borderRadius: "4px",
              resize: "none",
              fontSize: "16px",
              fontFamily: "sans-serif",
              lineHeight: "1.5",
            }}
          />
        </div>

        <div>
          <label
            style={{
              display: "block",
              marginBottom: "8px",
              fontWeight: "bold",
              color: "#555",
            }}
          >
            样式设置
          </label>

          <div style={{ marginBottom: "15px" }}>
            <span
              style={{
                fontSize: "12px",
                color: "#777",
                display: "block",
                marginBottom: "4px",
              }}
            >
              格子样式
            </span>
            <div
              style={{
                display: "flex",
                gap: "0",
                border: "1px solid #ddd",
                borderRadius: "4px",
                overflow: "hidden",
              }}
            >
              <button
                onClick={() => setGridType("tianzi")}
                style={{
                  flex: 1,
                  padding: "8px",
                  background: gridType === "tianzi" ? "#eef" : "#fff",
                  border: "none",
                  borderRight: "1px solid #ddd",
                  cursor: "pointer",
                  color: gridType === "tianzi" ? "#333" : "#666",
                  fontWeight: gridType === "tianzi" ? "bold" : "normal",
                }}
              >
                田字格
              </button>
              <button
                onClick={() => setGridType("fang")}
                style={{
                  flex: 1,
                  padding: "8px",
                  background: gridType === "fang" ? "#eef" : "#fff",
                  border: "none",
                  cursor: "pointer",
                  color: gridType === "fang" ? "#333" : "#666",
                  fontWeight: gridType === "fang" ? "bold" : "normal",
                }}
              >
                方格
              </button>
            </div>
          </div>

          <div style={{ marginBottom: "10px" }}>
            <span
              style={{
                fontSize: "12px",
                color: "#777",
                display: "block",
                marginBottom: "4px",
              }}
            >
              格子颜色
            </span>
            <div style={{ display: "flex", gap: "10px" }}>
              <ColorButton
                color="#e74c3c"
                selected={gridColor === "#e74c3c"}
                onClick={() => setGridColor("#e74c3c")}
                label="红色"
              />
              <ColorButton
                color="#27ae60"
                selected={gridColor === "#27ae60"}
                onClick={() => setGridColor("#27ae60")}
                label="绿色"
              />
              <ColorButton
                color="#000000"
                selected={gridColor === "#000000"}
                onClick={() => setGridColor("#000000")}
                label="黑色"
              />
            </div>
          </div>

          <div>
            <span
              style={{
                fontSize: "12px",
                color: "#777",
                display: "block",
                marginBottom: "4px",
              }}
            >
              文字颜色
            </span>
            <div style={{ display: "flex", gap: "10px" }}>
              <ColorButton
                color="#2c3e50"
                selected={textColor === "#2c3e50"}
                onClick={() => setTextColor("#2c3e50")}
                label="标准黑/深蓝"
              />
              <ColorButton
                color="#d1d1d1"
                selected={textColor === "#d1d1d1"}
                onClick={() => setTextColor("#d1d1d1")}
                label="描红 (浅灰)"
              />
              <ColorButton
                color="#2980b9"
                selected={textColor === "#2980b9"}
                onClick={() => setTextColor("#2980b9")}
                label="蓝色"
              />
              <ColorButton
                color="#c0392b"
                selected={textColor === "#c0392b"}
                onClick={() => setTextColor("#c0392b")}
                label="红色"
              />
            </div>
          </div>
        </div>

        <button
          onClick={handlePrint}
          style={{
            padding: "12px",
            backgroundColor: "#3498db",
            color: "white",
            border: "none",
            borderRadius: "6px",
            fontSize: "16px",
            fontWeight: "bold",
            cursor: "pointer",
            transition: "background 0.2s",
            marginTop: "10px",
          }}
        >
          🖨️ 打印 / 另存为 PDF
        </button>
      </div>

      {/* Main Preview Area */}
      <div
        className="main-content"
        style={{
          marginLeft: "600px",
          flex: 1,
          padding: "40px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          backgroundColor: "#f0f2f5",
        }}
      >
        {pages.map((cells, index) => (
          <A4Page
            key={index}
            cells={cells}
            pageNumber={index + 1}
            color={gridColor}
            textColor={textColor}
            headerInfo={{ schoolClass, name, studentId }}
            gridType={gridType}
            isLastPage={index === pages.length - 1}
          />
        ))}

        <div className="no-print" style={{ color: "#666", marginTop: "20px" }}>
          预览模式：A4 纸张布局 ({COLS}列 x {ROWS}行)
        </div>
      </div>
    </div>
  );
};

const root = createRoot(document.getElementById("root")!);
root.render(<App />);
