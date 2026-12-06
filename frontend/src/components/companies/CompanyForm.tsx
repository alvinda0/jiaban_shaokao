import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import type { Company } from '@/services/company.service'
import styles from './CompanyForm.module.css'

interface CompanyFormProps {
  company?: Company | null
  onSubmit: (id: string | undefined, data: Partial<Company>) => Promise<void>
  onClose: () => void
}

export default function CompanyForm({ company, onSubmit, onClose }: CompanyFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState<Partial<Company>>({
    name: '',
    slug: '',
    description: '',
    logo_url: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    province: '',
    postal_code: '',
    country: '',
    website: ''
  })

  useEffect(() => {
    if (company) {
      setFormData(company)
    }
  }, [company])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onSubmit(company?.id, formData)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className={styles.modal}>
      <div className={styles.backdrop} onClick={onClose}></div>
      <div className={styles.content}>
        <div className={styles.header}>
          <h2>{company ? 'Edit Company' : 'New Company'}</h2>
          <button onClick={onClose} className={styles.closeBtn}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.section}>
            <h3>Basic Information</h3>
            <div className={styles.formGroup}>
              <label htmlFor="name">Company Name *</label>
              <input
                id="name"
                name="name"
                type="text"
                value={formData.name || ''}
                onChange={handleChange}
                required
                placeholder="e.g., Shaokao Restaurant Group"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="slug">URL Slug</label>
              <input
                id="slug"
                name="slug"
                type="text"
                value={formData.slug || ''}
                onChange={handleChange}
                placeholder="e.g., shaokao-group"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={formData.description || ''}
                onChange={handleChange}
                placeholder="Company description..."
                rows={3}
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="logo_url">Logo URL</label>
              <input
                id="logo_url"
                name="logo_url"
                type="url"
                value={formData.logo_url || ''}
                onChange={handleChange}
                placeholder="https://..."
              />
            </div>
          </div>

          <div className={styles.section}>
            <h3>Contact Information</h3>
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label htmlFor="phone">Phone</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone || ''}
                  onChange={handleChange}
                  placeholder="+62 ..."
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email || ''}
                  onChange={handleChange}
                  placeholder="company@example.com"
                />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="website">Website</label>
              <input
                id="website"
                name="website"
                type="url"
                value={formData.website || ''}
                onChange={handleChange}
                placeholder="https://..."
              />
            </div>
          </div>

          <div className={styles.section}>
            <h3>Address</h3>
            <div className={styles.formGroup}>
              <label htmlFor="address">Street Address</label>
              <input
                id="address"
                name="address"
                type="text"
                value={formData.address || ''}
                onChange={handleChange}
                placeholder="Street address..."
              />
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label htmlFor="city">City</label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  value={formData.city || ''}
                  onChange={handleChange}
                  placeholder="City..."
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="province">Province</label>
                <input
                  id="province"
                  name="province"
                  type="text"
                  value={formData.province || ''}
                  onChange={handleChange}
                  placeholder="Province..."
                />
              </div>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label htmlFor="postal_code">Postal Code</label>
                <input
                  id="postal_code"
                  name="postal_code"
                  type="text"
                  value={formData.postal_code || ''}
                  onChange={handleChange}
                  placeholder="12345"
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="country">Country</label>
                <input
                  id="country"
                  name="country"
                  type="text"
                  value={formData.country || ''}
                  onChange={handleChange}
                  placeholder="Indonesia"
                />
              </div>
            </div>
          </div>

          <div className={styles.footer}>
            <button type="button" onClick={onClose} className={styles.btnCancel}>
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className={styles.btnSubmit}>
              {isSubmitting ? 'Saving...' : company ? 'Update Company' : 'Create Company'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
