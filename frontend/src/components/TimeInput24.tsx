import React from 'react'
import styles from './TimeInput24.module.css'

interface TimeInput24Props {
  value: string
  onChange: (time: string) => void
  label: string
}

export default function TimeInput24({ value, onChange, label }: TimeInput24Props) {
  const [hours, setHours] = React.useState(value.split(':')[0] || '09')
  const [minutes, setMinutes] = React.useState(value.split(':')[1] || '00')

  React.useEffect(() => {
    const parts = value.split(':')
    setHours(parts[0] || '09')
    setMinutes(parts[1] || '00')
  }, [value])

  const handleHourChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const h = e.target.value.padStart(2, '0').slice(0, 2)
    if (parseInt(h) <= 23) {
      setHours(h)
      onChange(`${h}:${minutes}`)
    }
  }

  const handleMinuteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const m = e.target.value.padStart(2, '0').slice(0, 2)
    if (parseInt(m) <= 59) {
      setMinutes(m)
      onChange(`${hours}:${m}`)
    }
  }

  return (
    <div>
      <label className={styles.label}>{label}</label>
      <div className={styles.timeContainer}>
        <div className={styles.timeGroup}>
          <input
            type="number"
            min="0"
            max="23"
            value={hours}
            onChange={handleHourChange}
            className={styles.timeInput}
            placeholder="00"
          />
          <span className={styles.separator}>:</span>
          <input
            type="number"
            min="0"
            max="59"
            value={minutes}
            onChange={handleMinuteChange}
            className={styles.timeInput}
            placeholder="00"
          />
        </div>
        <span className={styles.timeDisplay}>
          {hours.padStart(2, '0')}:{minutes.padStart(2, '0')}
        </span>
      </div>
    </div>
  )
}
