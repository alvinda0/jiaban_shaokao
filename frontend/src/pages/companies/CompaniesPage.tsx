import { useEffect, useState, useCallback } from 'react'
import { Search, Plus, Edit2, Trash2, Users } from 'lucide-react'
import toast, { Toaster } from 'react-hot-toast'
import * as companyService from '@/services/company.service'
import type { Company } from '@/services/company.service'
import styles from './CompaniesPage.module.css'
import CompanyForm from '@/components/companies/CompanyForm'

export default function CompaniesPage() {
  // State
  const [companies, setCompanies] = useState<Company[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCompanies, setTotalCompanies] = useState(0)

  // Modals
  const [showFormModal, setShowFormModal] = useState(false)
  const [editingCompany, setEditingCompany] = useState<Company | null>(null)

  // Load companies
  const loadCompanies = useCallback(async (page: number = 1) => {
    try {
      setIsLoading(true)
      const response = await companyService.getCompanies({
        page,
        limit: 10,
        search: searchQuery || undefined
      })

      // Convert store_count and member_count to numbers
      const normalizedCompanies = response.data.map(company => ({
        ...company,
        store_count: Number(company.store_count) || 0,
        member_count: Number(company.member_count) || 0
      }))

      setCompanies(normalizedCompanies)
      if (response.pagination) {
        setTotalPages(response.pagination.totalPages)
        setTotalCompanies(Number(response.pagination.total) || 0)
        setCurrentPage(response.pagination.page)
      }
    } catch (error: any) {
      console.error('Error loading companies:', error)
      toast.error(error.response?.data?.message || 'Failed to load companies')
    } finally {
      setIsLoading(false)
    }
  }, [searchQuery])

  // Handle save company (create or update)
  const handleSaveCompany = async (id: string | undefined, data: Partial<Company>) => {
    try {
      if (id) {
        await companyService.updateCompany(id, data)
        toast.success('Company updated successfully')
      } else {
        await companyService.createCompany(data)
        toast.success('Company created successfully')
      }
      setShowFormModal(false)
      setEditingCompany(null)
      await loadCompanies(id ? currentPage : 1)
    } catch (error: any) {
      console.error('Error saving company:', error)
      toast.error(error.response?.data?.message || 'Failed to save company')
    }
  }

  // Handle delete company
  const handleDeleteCompany = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this company?')) return

    try {
      await companyService.deleteCompany(id)
      toast.success('Company deleted successfully')
      await loadCompanies(currentPage)
    } catch (error: any) {
      console.error('Error deleting company:', error)
      toast.error(error.response?.data?.message || 'Failed to delete company')
    }
  }

  // Handle view members
  const handleViewMembers = (_company: Company) => {
    // TODO: Implement members management modal
    toast.success('Members feature coming soon')
  }

  // Handle edit company
  const handleEditCompany = (company: Company) => {
    setEditingCompany(company)
    setShowFormModal(true)
  }

  // Load on mount
  useEffect(() => {
    loadCompanies(1)
  }, [loadCompanies])

  // Search effect - reset page dan load
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery])

  return (
    <div className={styles.page}>
      <Toaster position="top-right" />

      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1>🏢 Companies</h1>
          <p>Total: {totalCompanies} companies</p>
        </div>
        <button
          onClick={() => {
            setEditingCompany(null)
            setShowFormModal(true)
          }}
          className={styles.btnCreate}
        >
          <Plus size={20} />
          New Company
        </button>
      </div>

      {/* Search */}
      <div className={styles.searchSection}>
        <div className={styles.searchBox}>
          <Search size={18} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search companies..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.searchInput}
          />
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Loading companies...</p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && companies.length === 0 && (
        <div className={styles.empty}>
          <p>No companies found</p>
        </div>
      )}

      {/* Companies Grid */}
      {!isLoading && companies.length > 0 && (
        <>
          <div className={styles.companiesGrid}>
            {companies.map((company) => (
              <div key={company.id} className={styles.companyCard}>
                {/* Card Header */}
                <div className={styles.cardHeader}>
                  {company.logo_url && (
                    <img src={company.logo_url} alt={company.name} className={styles.logo} />
                  )}
                  <div className={styles.cardTitle}>
                    <h3>{company.name}</h3>
                    <p className={styles.slug}>{company.slug}</p>
                  </div>
                </div>

                {/* Card Body */}
                <div className={styles.cardBody}>
                  {company.description && <p>{company.description}</p>}
                  <div className={styles.meta}>
                    <span className={styles.badge}>📦 {company.store_count || 0} stores</span>
                    <span className={styles.badge}>👥 {company.member_count || 0} members</span>
                  </div>
                </div>

                {/* Card Footer */}
                <div className={styles.cardFooter}>
                  <button
                    onClick={() => handleViewMembers(company)}
                    className={styles.btnAction}
                    title="View Members"
                  >
                    <Users size={18} />
                  </button>
                  <button
                    onClick={() => handleEditCompany(company)}
                    className={styles.btnAction}
                    title="Edit"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={() => handleDeleteCompany(company.id)}
                    className={`${styles.btnAction} ${styles.btnDelete}`}
                    title="Delete"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className={styles.pagination}>
              <button
                onClick={() => loadCompanies(currentPage - 1)}
                disabled={currentPage === 1}
                className={styles.paginationBtn}
              >
                Previous
              </button>
              <span className={styles.pageInfo}>
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => loadCompanies(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={styles.paginationBtn}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {showFormModal && (
        <CompanyForm
          company={editingCompany}
          onSubmit={handleSaveCompany}
          onClose={() => {
            setShowFormModal(false)
            setEditingCompany(null)
          }}
        />
      )}
    </div>
  )
}
