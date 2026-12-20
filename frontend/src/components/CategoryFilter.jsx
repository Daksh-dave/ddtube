const CATEGORIES = ['All', 'Long Videos', 'Food', 'Places', 'Animals', 'Cars']

const CategoryFilter = ({ active, onChange }) => {
  return (
    <div
      className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
      role="tablist"
      aria-label="Filter videos by category"
    >
      {CATEGORIES.map((cat, index) => (
        <button
          key={cat}
          type="button"
          role="tab"
          aria-selected={active === cat}
          onClick={() => onChange(cat)}
          className={`chip-studio ${active === cat ? 'active' : ''}`}
        >
          <span className="text-[11px] opacity-60 tabular-nums">
            {String(index).padStart(2, '0')}
          </span>
          <span>{cat}</span>
        </button>
      ))}
    </div>
  )
}

export default CategoryFilter
