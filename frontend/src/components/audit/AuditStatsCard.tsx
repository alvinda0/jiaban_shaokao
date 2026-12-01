interface AuditStatsCardProps {
  title: string
  value: number
  icon: string
  color: 'blue' | 'green' | 'purple' | 'emerald' | 'red'
}

const colorClasses = {
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  green: 'bg-green-50 text-green-700 border-green-200',
  purple: 'bg-purple-50 text-purple-700 border-purple-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  red: 'bg-red-50 text-red-700 border-red-200',
}

export default function AuditStatsCard({
  title,
  value,
  icon,
  color,
}: AuditStatsCardProps) {
  return (
    <div 
      className={`${colorClasses[color]} border rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow`}
      style={{ minHeight: '140px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
    >
      <div>
        <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>{icon}</div>
        <p style={{ fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', opacity: 0.75 }}>{title}</p>
      </div>
      <p style={{ fontSize: '1.875rem', fontWeight: 'bold' }}>{value.toLocaleString()}</p>
    </div>
  )
}
