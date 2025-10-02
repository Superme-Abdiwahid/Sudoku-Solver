// src/SudokuBoard.js
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { solveSudoku } from './solver';
import './SudokuBoard.css';

const emptyBoard = () => Array.from({ length: 9 }, () => Array(9).fill(0));

function computeConflicts(board) {
  const conflicts = new Set();

  for (let r = 0; r < 9; r++) {
    const seen = new Map();
    for (let c = 0; c < 9; c++) {
      const v = board[r][c];
      if (!v) continue;
      if (seen.has(v)) {
        conflicts.add(`${r}-${c}`);
        for (const col of seen.get(v)) conflicts.add(`${r}-${col}`);
        seen.get(v).push(c);
      } else {
        seen.set(v, [c]);
      }
    }
  }

  for (let c = 0; c < 9; c++) {
    const seen = new Map();
    for (let r = 0; r < 9; r++) {
      const v = board[r][c];
      if (!v) continue;
      if (seen.has(v)) {
        conflicts.add(`${r}-${c}`);
        for (const row of seen.get(v)) conflicts.add(`${row}-${c}`);
        seen.get(v).push(r);
      } else {
        seen.set(v, [r]);
      }
    }
  }

  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const seen = new Map();
      for (let r = br * 3; r < br * 3 + 3; r++) {
        for (let c = bc * 3; c < bc * 3 + 3; c++) {
          const v = board[r][c];
          if (!v) continue;
          if (seen.has(v)) {
            conflicts.add(`${r}-${c}`);
            for (const [rr, cc] of seen.get(v)) conflicts.add(`${rr}-${cc}`);
            seen.get(v).push([r, c]);
          } else {
            seen.set(v, [[r, c]]);
          }
        }
      }
    }
  }

  return conflicts;
}

function isBoardDigitsValid(board) {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = board[r][c];
      if (!(v >= 0 && v <= 9)) return false;
    }
  }
  return true;
}

export default function SudokuBoard() {
  const [board, setBoard] = useState(emptyBoard());
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState('');
  const boardRef = useRef(null);

  const conflicts = useMemo(() => computeConflicts(board), [board]);
  const hasConflicts = conflicts.size > 0;

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(''), 1800);
    return () => clearTimeout(id);
  }, [toast]);

  const setCell = (r, c, v) => {
    setBoard(prev =>
      prev.map((row, ri) => row.map((cell, ci) => (ri === r && ci === c ? v : cell))),
    );
  };

  const focusCell = (r, c) => {
    const el = boardRef.current?.querySelector(`[data-cell="${r}-${c}"]`);
    el?.focus();
  };

  const onChange = (e, r, c) => {
    const raw = e.target.value;
    if (raw === '' || raw === undefined || raw === null) {
      setCell(r, c, 0);
      return;
    }
    const digit = raw.replace(/\D/g, '').slice(0, 1); 
    if (!digit) {
      e.target.value = board[r][c] || '';
      return;
    }
    const value = parseInt(digit, 10);
    if (value < 1 || value > 9) {
      setToast('Enter a number 1–9');
      return;
    }
    setCell(r, c, value);
  };

  const onKeyDown = (e, r, c) => {
    if (['Backspace', 'Delete'].includes(e.key)) {
      setCell(r, c, 0);
      e.preventDefault();
    }
    if (e.key === 'ArrowUp' && r > 0) { focusCell(r - 1, c); e.preventDefault(); }
    if (e.key === 'ArrowDown' && r < 8) { focusCell(r + 1, c); e.preventDefault(); }
    if (e.key === 'ArrowLeft' && c > 0) { focusCell(r, c - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight' && c < 8) { focusCell(r, c + 1); e.preventDefault(); }
  };

  const onPaste = (e, r, c) => {
    const text = (e.clipboardData.getData('text') || '').replace(/\D/g, '');
    if (!text) return e.preventDefault();
    const value = parseInt(text[0], 10);
    if (!value || value < 1 || value > 9) {
      setToast('Paste a digit 1–9');
      return e.preventDefault();
    }
    setCell(r, c, value);
    e.preventDefault();
  };

  const validateBeforeSolve = () => {
    if (!isBoardDigitsValid(board)) {
      setError('Only digits 1–9 are allowed.');
      setShowModal(true);
      return false;
    }
    if (hasConflicts) {
      setError('Board has conflicts. Fix highlighted cells before solving.');
      setShowModal(true);
      return false;
    }
    return true;
  };

  const handleSolve = () => {
    if (!validateBeforeSolve()) return;
    const { solvable, board: solved } = solveSudoku(board.map(row => [...row]));
    if (!solvable) {
      setError('This puzzle cannot be solved. Please adjust the inputs.');
      setShowModal(true);
      return;
    }
    setBoard(solved);
    setToast('Solved!');
  };

  const handleCheck = () => {
    if (!isBoardDigitsValid(board)) {
      setError('Only digits 1–9 are allowed.');
      setShowModal(true);
      return;
    }
    setToast(hasConflicts ? 'Conflicts highlighted' : 'Looks good so far');
  };

  const handleClear = () => {
    setBoard(emptyBoard());
    setToast('Cleared');
  };

  return (
    <div className="sudoku-app">
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      {showModal && (
        <div className="modal" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">Heads up</div>
            <div className="modal-body">{error}</div>
            <div className="modal-footer">
              <button onClick={() => setShowModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <header className="card-header">
          <h1>Sudoku</h1>
          <p className="subtitle">Type digits 1–9. Conflicts glow red.</p>
        </header>

  
        <div className="board" ref={boardRef}>
          {Array.from({ length: 9 }).map((_, r) =>
            Array.from({ length: 9 }).map((_, c) => {
              const key = `${r}-${c}`;
              const conflict = conflicts.has(key);
              const lastCol = c === 8 ? ' last-col' : '';
              const lastRow = r === 8 ? ' last-row' : '';
              const thickRight = (c === 2 || c === 5) ? ' thick-right' : '';
              const thickBottom = (r === 2 || r === 5) ? ' thick-bottom' : '';
              const val = board[r][c] || '';
              return (
                <input
                  key={key}
                  data-cell={key}
                  className={`cell${conflict ? ' conflict' : ''}${lastCol}${lastRow}${thickRight}${thickBottom}`}
                  inputMode="numeric"
                  pattern="[1-9]"
                  maxLength={1}
                  value={val}
                  onChange={(e) => onChange(e, r, c)}
                  onKeyDown={(e) => onKeyDown(e, r, c)}
                  onPaste={(e) => onPaste(e, r, c)}
                  aria-label={`Row ${r + 1} Column ${c + 1}${conflict ? ' conflicting' : ''}`}
                />
              );
            }),
          )}
        </div>

        <div className="controls">
          <button className="btn primary" onClick={handleSolve} disabled={hasConflicts}>
            Solve
          </button>
          <button className="btn" onClick={handleCheck}>
            Check
          </button>
          <button className="btn" onClick={handleClear}>
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
