export const CELL = 6;
const PITCH = CELL + 4;

export interface GridLayout {
  columns: number;
  height: number;
  /** Top-left corner of a week. Rows are centered, including a short last one. */
  position: (week: number) => { x: number; y: number };
}

export const layoutGrid = (total: number, width: number): GridLayout => {
  const columns = Math.max(1, Math.floor((width - CELL) / PITCH) + 1);
  const rows = Math.ceil(total / columns);
  const lastRow = total - (rows - 1) * columns;

  return {
    columns,
    height: rows * PITCH - (PITCH - CELL),
    position: (week) => {
      const row = Math.floor(week / columns);
      const cells = row === rows - 1 ? lastRow : columns;
      const left = (width - (cells * PITCH - (PITCH - CELL))) / 2;
      return { x: left + (week % columns) * PITCH, y: row * PITCH };
    },
  };
};
