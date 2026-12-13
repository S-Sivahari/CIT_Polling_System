import type { ReactNode } from 'react'

interface Props<Row> {
  rows: Row[]
  rowKey: (row: Row) => string | number
  columns: { header: string; cell: (row: Row) => ReactNode; className?: string }[]
  headerStyle: string
  empty: string
}

export default function Table<Row>({ rows, rowKey, columns, headerStyle, empty }: Props<Row>) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-600/50 shadow-lg">
      <table className="min-w-full">
        <thead className={`bg-gradient-to-r ${headerStyle}`}>
          <tr>
            {columns.map(({ header }) => (
              <th key={header} className="px-4 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="odd:bg-slate-800/60 even:bg-slate-700/30 hover:bg-slate-600/30">
              {columns.map(({ header, cell, className = 'text-slate-300' }) => (
                <td key={header} className={`px-4 py-3 text-sm ${className}`}>
                  {cell(row)}
                </td>
              ))}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-4 py-6 text-center text-sm text-slate-400">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
