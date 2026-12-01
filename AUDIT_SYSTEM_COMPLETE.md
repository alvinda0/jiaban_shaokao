# ✅ Audit Log System - Complete Implementation

Sistem audit log telah sepenuhnya diimplementasikan untuk **backend** dan **frontend**.

## 🎯 Backend System

### Database (PostgreSQL)
- **Table**: `audit_logs`
- **Columns**: 17 (id, user_id, username, user_role, action, resource_type, resource_id, endpoint, ip_address, user_agent, device_type, old_data, new_data, changes, status_code, error_message, created_at)
- **Indexes**: 7 (untuk fast queries)

### Key Features
✅ Automatic logging untuk semua POST, PUT, PATCH, DELETE requests  
✅ Support public orders (tercatat sebagai "customer")  
✅ Device detection (Chrome, Postman, Safari, Android, iOS, etc)  
✅ IP address tracking (IPv4 dan IPv6)  
✅ Field-by-field change tracking  
✅ Error tracking dengan HTTP status codes  
✅ Non-blocking: logging tidak memperlambat API  

### Backend Files
- `src/migrations/070_create_audit_logs.sql` - Database schema reference
- `src/migrations/run-audit-migration.js` - Migration runner
- `src/models/audit.model.js` - Database operations
- `src/services/audit.service.js` - Core logging logic & middleware
- `src/services/audit.helper.js` - Helper functions untuk controllers
- `src/controllers/audit.controller.js` - API endpoints
- `src/routes/audit.routes.js` - Route definitions

### API Endpoints
```
GET    /api/audit-logs                              # Get all logs
GET    /api/audit-logs/user/:userId                 # Get user's logs
GET    /api/audit-logs/resource/:type/:id           # Get resource changes
GET    /api/audit-logs/ip/:ipAddress                # Get logs from IP
GET    /api/audit-logs/stats                        # Get statistics
DELETE /api/audit-logs/:id                          # Delete log
```

### Setup Backend
```bash
cd backend
node src/migrations/run-audit-migration.js
```

---

## 🎨 Frontend System

### Superuser-Only Dashboard
Only users with `role: 'superuser'` can access the audit logs dashboard.

### Pages & Components
- `src/pages/audit/AuditLogsPage.tsx` - Main page
- `src/components/audit/AuditStatsCard.tsx` - Stats cards
- `src/components/audit/AuditFiltersForm.tsx` - Advanced filters
- `src/components/audit/AuditLogsTable.tsx` - Logs table
- `src/components/audit/AuditLogDetail.tsx` - Detail modal

### Key Features
✅ Access control: Superuser only  
✅ Statistics dashboard with 5 metrics  
✅ Advanced filtering (username, action, resource, IP)  
✅ Paginated logs table  
✅ Click-to-filter from stats  
✅ Detailed view modal  
✅ Color-coded action badges  
✅ Responsive design  

### Frontend Files
- `src/services/audit.service.ts` - API service
- `src/pages/audit/AuditLogsPage.tsx` - Main page
- `src/components/audit/AuditStatsCard.tsx` - Stats card component
- `src/components/audit/AuditFiltersForm.tsx` - Filters form
- `src/components/audit/AuditLogsTable.tsx` - Table component
- `src/components/audit/AuditLogDetail.tsx` - Detail modal

### Setup Frontend
Routes sudah diupdate di:
- `src/App.tsx` - Added `/audit-logs` route
- `src/components/layout/Sidebar.tsx` - Added menu item (superuser only)

No additional setup needed - just npm start!

---

## 📊 Statistics Dashboard

### Cards Displayed
1. **Total Logs** (last 30 days)
2. **Unique Users**
3. **Unique IP Addresses**
4. **Total Creates (POST)**
5. **Total Errors**

### Additional Sections
- **Top Users (Last 7 days)** - Click to filter
- **Top Resources (Last 7 days)** - Click to filter

---

## 🔍 Advanced Filtering

### Filter Options
- Username (supports "customer" for public orders)
- Action (POST, PUT, PATCH, DELETE)
- Resource Type (orders, products, users, etc)
- IP Address (IPv4 or IPv6)
- Sort By (Date, User, Action, Resource)
- Order (Newest First / Oldest First)

### Filter Behavior
- Filters apply instantly
- Can combine multiple filters
- Clear all button to reset
- Remember current filters during pagination

---

## 👁️ Detailed View Modal

When clicking "View Details" or any log row, see:

### Section 1: Basic Info
- Action (with color badge)
- Status Code (green/orange/red)
- Resource Type & ID
- Timestamp

### Section 2: User & Device
- Username
- Role
- Device Type
- IP Address
- Full Endpoint
- User Agent

### Section 3: Changes Summary
- Field-by-field changes
- Each field shows:
  - Icon (➕ added, ✏️ modified, ❌ removed)
  - Old value
  - New value
  - Color-coded background

### Section 4: Data
- **Old Data** (JSON format)
- **New Data** (JSON format)
- **Error Message** (if any)

---

## 🔐 Access Control

### Permissions
| Resource | Permission |
|----------|-----------|
| View audit logs | Superuser only |
| Access dashboard | Superuser only |
| Menu visibility | Superuser only |

### Non-Superuser Access
- Gets "🔒 Access Denied" message
- Shows current role
- Redirects on page load

---

## 📈 Data Recorded

### For Every Change
1. **Who**: username, user_id, user_role
2. **What**: action, resource_type, resource_id
3. **Where**: endpoint, ip_address, device_type
4. **When**: created_at timestamp
5. **How**: old_data, new_data, changes
6. **Status**: status_code, error_message
7. **Device**: user_agent, device_type

### Special Handling
- **Public Orders**: Recorded as username "customer" with user_id = NULL
- **Device Detection**: Automatically detects browser, mobile, API tools
- **Field Tracking**: Each changed field shows old → new with type

---

## 🚀 Usage Flow

### For Superuser

1. **Login** → Navigate to dashboard
2. **Click "Audit Logs"** in sidebar
3. **See Statistics** → Overview of all activity
4. **Filter Results** → Find specific activity
5. **View Details** → Click any row to see full details
6. **Monitor** → Regularly check for suspicious activity

### Example Queries

```
# View customer orders
Filter: username = "customer", action = "POST", resourceType = "orders"

# View user's activity
Filter: username = "john_doe"

# View from specific IP
Filter: ipAddress = "192.168.1.100"

# View deletions
Filter: action = "DELETE"

# View errors
Filter by sorting
```

---

## 🎨 Visual Design

### Color Scheme
- **Blue**: Primary actions and links
- **Green**: Create operations (POST) and success
- **Red**: Delete operations (DELETE) and errors
- **Purple**: Statistics and analytics
- **Yellow/Orange**: Warnings and partial updates

### Responsive Layout
- **Mobile**: Stack layout, single column
- **Tablet**: 2-column grid for stats
- **Desktop**: 5-column grid for stats

### UI Elements
- Rounded cards with shadows
- Clear typography hierarchy
- Color-coded badges
- Expandable panels
- Modal dialogs
- Pagination controls
- Loading spinners

---

## 📋 Integration Guide

### Backend Controllers

To add audit logging to existing endpoints:

```javascript
// At top of controller file
const { auditCreate, auditPatch, auditDelete } = require('../services/audit.helper');

// For CREATE (POST)
auditCreate(req, 'orders', order.id, order, 201)
  .catch(err => console.error('Audit error:', err));

// For UPDATE (PUT/PATCH)
auditPatch(req, 'orders', id, oldData, newData, 200)
  .catch(err => console.error('Audit error:', err));

// For DELETE
auditDelete(req, 'orders', id, oldData, 200)
  .catch(err => console.error('Audit error:', err));
```

### Frontend Usage

Already integrated! Just:
1. Navigate to `/audit-logs` (superuser only)
2. View statistics
3. Filter and search
4. Click to see details

---

## ✅ Verification Checklist

### Backend Setup
- [x] Migration created
- [x] Table created with 17 columns
- [x] 7 indexes created for performance
- [x] Middleware configured in app.js
- [x] Routes added to routing
- [x] API endpoints functional
- [x] Authentication check implemented

### Frontend Setup
- [x] Service created for API calls
- [x] Main page created
- [x] Components created (4 components)
- [x] Route added to App.tsx
- [x] Menu item added to Sidebar
- [x] Access control implemented
- [x] TypeScript types defined

### Features
- [x] Statistics dashboard
- [x] Advanced filtering
- [x] Detailed view modal
- [x] Pagination
- [x] Device detection
- [x] IP tracking
- [x] Error handling
- [x] Loading states
- [x] Empty states
- [x] Responsive design

---

## 🔄 Data Flow

### Request Flow
1. **Client sends request** → POST/PUT/PATCH/DELETE
2. **Middleware captures** → auditLogMiddleware()
3. **Device detected** → parseDeviceType()
4. **IP extracted** → getIpAddress()
5. **Request processed** → Controller logic
6. **Response sent** → Back to client
7. **Audit log saved** → audit_logs table

### Frontend Flow
1. **Superuser navigates** to `/audit-logs`
2. **Access check** → Role validated
3. **Stats fetched** → GET /api/audit-logs/stats
4. **Logs fetched** → GET /api/audit-logs (with pagination)
5. **UI rendered** → Stats cards + table
6. **Filter applied** → GET /api/audit-logs (with filters)
7. **Detail viewed** → Modal popup with full data

---

## 💡 Tips & Best Practices

### For Backend
- Use `.catch()` not `await` on audit helper (non-blocking)
- Filter sensitive fields (password, tokens) before logging
- Use consistent resource_type names
- Always log both success and error cases

### For Frontend
- Use filters to find specific activity
- Click stats to quickly filter by user/resource
- Check "Top Users" and "Top Resources" for insights
- Monitor errors in status code column
- Use pagination for large datasets

### Performance
- Database indexes optimized for common queries
- Non-blocking logging won't slow down API
- Frontend pagination limits data per page
- Efficient filtering on backend

---

## 🎓 Examples

### Example 1: Track Public Customer Order
```
Time: 2024-01-15 10:30:00
User: customer (no login)
Action: POST
Resource: orders #123
Device: Chrome
IP: 192.168.1.100
Status: 201
Changes: 
  - total: added (100000)
  - status: added (pending)
  - customer_name: added (Budi)
```

### Example 2: Admin Updates Order Status
```
Time: 2024-01-15 11:45:00
User: john_doe (superuser)
Action: PATCH
Resource: orders #123
Device: Postman
IP: 192.168.1.50
Status: 200
Changes:
  - status: modified (pending → completed)
```

### Example 3: Delete Product
```
Time: 2024-01-15 12:00:00
User: manager (admin)
Action: DELETE
Resource: products #456
Device: Safari
IP: 192.168.1.75
Status: 200
Changes:
  - name: removed (Product Name)
  - price: removed (50000)
```

---

## 🚨 Troubleshooting

### Backend
**Logs not appearing?**
- Check table exists: `SELECT * FROM audit_logs LIMIT 1;`
- Check middleware loaded in app.js
- Check database connection

**Performance issue?**
- Database indexes already optimized
- Use pagination in queries
- Archive old logs if needed

### Frontend
**Can't access audit logs?**
- Check you're logged in as superuser
- Check route `/audit-logs` is working
- Check API responses in browser console

**No data showing?**
- Check API is running
- Check filters are set correctly
- Check pagination offset
- Check date range

---

## 📞 Support

For issues:
1. Check documentation files
2. Check database directly
3. Check API responses
4. Check browser console for errors
5. Check server logs

---

## 🎉 Summary

**Complete audit log system implemented:**

✅ **Backend**: Automatic logging for all data changes  
✅ **Frontend**: Superuser-only dashboard with filtering  
✅ **Security**: Access control & permission checking  
✅ **Performance**: Indexed database & non-blocking logs  
✅ **UX**: Beautiful UI with detailed views  
✅ **Data**: Track users, devices, IPs, changes  

**Ready for production use!**

Access dashboard: `http://localhost:3000/audit-logs` (superuser only)
