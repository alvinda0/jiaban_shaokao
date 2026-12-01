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
    <div className={`${colorClasses[color]} border rounded-lg p-4`}>
      <div className="text-2xl mb-2">{icon}</div>
      <p className="text-sm font-medium opacity-75">{title}</p>
      <p className="text-2xl font-bold">{value.toLocaleString()}</p>
    </div>
  )
}
