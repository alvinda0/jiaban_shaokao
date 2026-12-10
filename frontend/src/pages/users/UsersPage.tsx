import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getUsers,
  getRoles,
  createUser,
  updateUser,
  deleteUser,
  addStoreToOwner,
  getOwnerStores,
  type User,
  type UserPayload,
} from '@/services/user.service'
import { getStores, type Store } from '@/services/store.service'
import styles from './UsersPage.module.css'

interface FormState {
  name: string
  email: string
  password: string
  role_id: string
  store_id: string
  owner_stores: string[] // Multiple stores for owner role
  is_active: number
}

const defaultForm: FormState = {
  name: '',
  email: '',
  password: '',
  role_id: '',
  store_id: '',
  owner_stores: [],
  is_active: 1,
}

export default function UsersPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState<'create' | 'edit' | null>(null)
  const [editTarget, setEditTarget] = useState<User | null>(null)
  const [form, setForm] = useState<FormState>(defaultForm)
  const [confirmDelete, setConfirmDelete] = useState<User | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const { data: usersData, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: getUsers,
  })

  const { data: rolesData } = useQuery({
    queryKey: ['roles'],
    queryFn: getRoles,
  })

  const { data: storesData } = useQuery({
    queryKey: ['stores'],
    queryFn: getStores,
  })

  const users: User[] = usersData?.data ?? []
  const roles = rolesData?.data ?? []
  const stores: Store[] = storesData?.data ?? []

  // Mutations
  const createMutation = useMutation({
    mutationFn: async (payload: any) => {
      const { owner_stores, ...userPayload } = payload
      console.log('Creating user with payload:', userPayload)
      console.log('Owner stores:', owner_stores)
      
      const result = await createUser(userPayload)
      console.log('User created, result:', result)
      
      // If owner role, assign stores after user creation
      if (owner_stores && owner_stores.length > 0 && result.data?.id) {
        console.log(`Assigning ${owner_stores.length} stores to owner ${result.data.id}`)
        for (const storeId of owner_stores) {
          try {
            console.log(`Assigning store ${storeId}...`)
            await addStoreToOwner(result.data.id, storeId)
            console.log(`Store ${storeId} assigned successfully`)
          } catch (err) {
            console.error(`Failed to assign store ${storeId}:`, err)
            throw err
          }
        }
      } else {
        console.log('No stores to assign or no user ID returned')
      }
      
      return result
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      closeModal()
    },
    onError: (err) => {
      console.error('Create mutation error:', err)
    },
  })

  const updateMutation = useMutation({
    mutationFn: (payload: Partial<UserPayload>) =>
      updateUser(editTarget!.id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      closeModal()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      setConfirmDelete(null)
    },
  })

  // Handlers
  const openCreate = () => {
    setForm(defaultForm)
    setModal('create')
  }

  const openEdit = async (user: User) => {
    setEditTarget(user)
    
    // Find role_id from role_name jika tidak ada
    const roleId = user.role_id || roles.find(r => r.name === user.role_name)?.id || ''
    
    // Jika owner, fetch stores yang sudah di-assign
    let ownerStores: string[] = []
    if (user.role_name === 'owner') {
      try {
        const result = await getOwnerStores(user.id)
        ownerStores = result.data?.map((s: any) => s.id) ?? []
        console.log('Loaded owner stores:', ownerStores)
      } catch (err) {
        console.error('Failed to load owner stores:', err)
      }
    }
    
    // Convert is_active to number (1 or 0)
    const isActive = typeof user.is_active === 'boolean' ? (user.is_active ? 1 : 0) : user.is_active
    
    setForm({
      name: user.name,
      email: user.email,
      password: '',
      role_id: roleId,
      store_id: user.store_id || '',
      owner_stores: ownerStores,
      is_active: isActive,
    })
    setModal('edit')
  }

  const closeModal = () => {
    setModal(null)
    setEditTarget(null)
    setForm(defaultForm)
    setShowPassword(false)
  }

  const handleSubmit = () => {
    if (modal === 'create') {
      const selectedRoleObj = roles.find(r => r.id === form.role_id)
      const isOwner = selectedRoleObj && selectedRoleObj.name === 'owner'
      
      console.log('Form data:', form)
      console.log('Is owner:', isOwner)
      console.log('Owner stores selected:', form.owner_stores)
      
      const payload: UserPayload = {
        name: form.name,
        email: form.email,
        password: form.password,
        role_id: form.role_id,
        store_id: isOwner ? null : (form.store_id || null),
        is_active: form.is_active,
      }
      
      // Pass owner_stores separately via mutation context
      const fullPayload = { ...payload, owner_stores: isOwner ? form.owner_stores : [] }
      console.log('Full payload to mutate:', fullPayload)
      createMutation.mutate(fullPayload)
    } else {
      const payload: Partial<UserPayload> = {
        name: form.name,
        email: form.email,
        role_id: form.role_id,
        store_id: roles.find(r => r.id === form.role_id)?.name === 'owner' ? null : (form.store_id || null),
        is_active: form.is_active,
      }
      // Tambahkan password jika diisi
      if (form.password.trim()) {
        payload.password = form.password
      }
      updateMutation.mutate(payload)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Pengguna</h1>
          <p className={styles.subtitle}>{users.length} pengguna</p>
        </div>
        <button className={styles.btnPrimary} onClick={openCreate}>
          + Tambah Pengguna
        </button>
      </div>

      {isLoading && <div className={styles.loading}>Loading...</div>}

      <div className={styles.table}>
        <table>
          <thead>
            <tr>
              <th>Nama</th>
              <th>Email</th>
              <th>Role</th>
              <th>Store</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>
                  <span className={styles.badge}>{user.role_name}</span>
                </td>
                <td>
                  {user.role_name === 'owner' && user.owner_stores
                    ? user.owner_stores
                    : user.store_name || '—'}
                </td>
                <td>
                  <span
                    className={
                      user.is_active ? styles.badgeActive : styles.badgeInactive
                    }
                  >
                    {user.is_active ? 'Aktif' : 'Non-aktif'}
                  </span>
                </td>
                <td>
                  <div className={styles.actions}>
                    <button
                      className={styles.btnEdit}
                      onClick={() => openEdit(user)}
                    >
                      ✏️
                    </button>
                    <button
                      className={styles.btnDelete}
                      onClick={() => setConfirmDelete(user)}
                    >
                      🗑️
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {users.length === 0 && !isLoading && (
          <div className={styles.empty}>
            <span>👤</span>
            <p>Belum ada pengguna. Klik "Tambah Pengguna" untuk membuat.</p>
          </div>
        )}
      </div>

      {/* Modal Create/Edit */}
      {(modal === 'create' || modal === 'edit') && (
        <div className={styles.overlay} onClick={closeModal}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>
                {modal === 'create'
                  ? '✨ Tambah Pengguna Baru'
                  : '✏️ Edit Pengguna'}
              </h2>
              <button className={styles.btnClose} onClick={closeModal}>
                ✕
              </button>
            </div>

            <div className={styles.modalBody}>
              <label className={styles.label}>Nama *</label>
              <input
                className={styles.input}
                placeholder="Contoh: John Doe"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                autoFocus
              />

              <label className={styles.label}>Email *</label>
              <input
                type="email"
                className={styles.input}
                placeholder="contoh@email.com"
                value={form.email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
                }
              />

              <label className={styles.label}>
                Password {modal === 'edit' ? '(kosongkan jika tidak diubah)' : '*'}
              </label>
              <div className={styles.passwordWrapper}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className={styles.input}
                  placeholder={modal === 'create' ? 'Minimal 6 karakter' : 'Isi untuk ubah password'}
                  value={form.password}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, password: e.target.value }))
                  }
                />
                <button
                  type="button"
                  className={styles.passwordToggle}
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>

              <label className={styles.label}>Role *</label>
              <select
                className={styles.select}
                value={form.role_id}
                onChange={(e) =>
                  setForm((f) => ({ ...f, role_id: e.target.value, owner_stores: [] }))
                }
              >
                <option value="">-- Pilih Role --</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>

              {/* Show store field untuk non-owner roles */}
              {form.role_id && roles.find(r => r.id === form.role_id)?.name !== 'owner' && (
                <>
                  <label className={styles.label}>Store (opsional)</label>
                  <select
                    className={styles.select}
                    value={form.store_id}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, store_id: e.target.value }))
                    }
                  >
                    <option value="">-- Tidak ada (Superuser) --</option>
                    {stores.map((store) => (
                      <option key={store.id} value={store.id}>
                        {store.name}
                      </option>
                    ))}
                  </select>
                </>
              )}

              {/* Show multi-select stores untuk owner role */}
              {form.role_id && roles.find(r => r.id === form.role_id)?.name === 'owner' && (
                <>
                  <label className={styles.label}>Pilih Store untuk Owner *</label>
                  <div className={styles.storeCheckboxes}>
                    {stores.length === 0 ? (
                      <p style={{ color: '#737373', margin: 0 }}>Tidak ada store tersedia</p>
                    ) : (
                      stores.map((store) => (
                        <label key={store.id} className={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={form.owner_stores.includes(store.id)}
                            onChange={(e) => {
                              console.log(`Store ${store.id} ${e.target.checked ? 'checked' : 'unchecked'}`)
                              if (e.target.checked) {
                                setForm((f) => ({
                                  ...f,
                                  owner_stores: [...f.owner_stores, store.id],
                                }))
                              } else {
                                setForm((f) => ({
                                  ...f,
                                  owner_stores: f.owner_stores.filter(
                                    (id) => id !== store.id
                                  ),
                                }))
                              }
                            }}
                          />
                          <span className={styles.checkboxText}>{store.name}</span>
                        </label>
                      ))
                    )}
                  </div>
                  {form.owner_stores.length === 0 && (
                    <p className={styles.helperText}>
                      ⚠️ Pilih minimal 1 store untuk owner
                    </p>
                  )}
                </>
              )}

              {modal === 'edit' && (
                <div className={styles.toggleContainer}>
                  <div className={styles.toggleWrapper}>
                    <div>
                      <div className={styles.toggleTitle}>Status Pengguna</div>
                      <div className={styles.toggleDesc}>
                        {form.is_active
                          ? 'Pengguna aktif dan dapat login'
                          : 'Pengguna tidak aktif'}
                      </div>
                    </div>
                    <label className={styles.toggle}>
                      <input
                        type="checkbox"
                        checked={form.is_active === 1}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            is_active: e.target.checked ? 1 : 0,
                          }))
                        }
                      />
                      <span className={styles.toggleSlider}></span>
                    </label>
                  </div>
                </div>
              )}

              {(createMutation.error || updateMutation.error) && (
                <p className={styles.errMsg}>
                  {(createMutation.error as any)?.response?.data?.message ||
                    (updateMutation.error as any)?.response?.data?.message ||
                    (createMutation.error as Error)?.message ||
                    (updateMutation.error as Error)?.message}
                </p>
              )}
            </div>

            <div className={styles.modalActions}>
              <button className={styles.btnSecondary} onClick={closeModal}>
                Batal
              </button>
              <button
                className={styles.btnPrimary}
                disabled={
                  !form.name ||
                  !form.email ||
                  !form.role_id ||
                  (modal === 'create' && !form.password) ||
                  (form.role_id && roles.find(r => r.id === form.role_id)?.name === 'owner' && form.owner_stores.length === 0) ||
                  createMutation.isPending ||
                  updateMutation.isPending
                }
                onClick={handleSubmit}
              >
                {createMutation.isPending || updateMutation.isPending
                  ? '⏳ Menyimpan...'
                  : modal === 'create'
                  ? '✓ Tambah Pengguna'
                  : '✓ Simpan Perubahan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Delete */}
      {confirmDelete && (
        <div className={styles.overlay} onClick={() => setConfirmDelete(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Hapus Pengguna</h2>
              <button
                className={styles.btnClose}
                onClick={() => setConfirmDelete(null)}
              >
                ✕
              </button>
            </div>

            <div className={styles.modalBody}>
              <p className={styles.modalDesc}>
                Yakin ingin menghapus pengguna{' '}
                <strong>{confirmDelete.name}</strong>?
              </p>

              {deleteMutation.error && (
                <p className={styles.errMsg}>
                  {(deleteMutation.error as any)?.response?.data?.message ||
                    (deleteMutation.error as Error)?.message}
                </p>
              )}
            </div>

            <div className={styles.modalActions}>
              <button
                className={styles.btnSecondary}
                onClick={() => setConfirmDelete(null)}
              >
                Batal
              </button>
              <button
                className={styles.btnDanger}
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(confirmDelete.id)}
              >
                {deleteMutation.isPending ? '⏳ Menghapus...' : '🗑️ Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
