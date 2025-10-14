# Employee Code Update Logic - Analysis & Fix

## Critical Issues Identified

### 1. **Primary Key Update Bug** ❌
**Problem:** After updating the employee_code (which is the primary key), the service attempted to retrieve the user using the OLD employee_code:

```javascript
// Old buggy code
await userRepository.update({ employee_code: id }, updateData);
updatedUser = await userRepository.findOneBy({ employee_code: id }); // ❌ Wrong! Uses old ID
```

If employee_code changed from "EMP001" to "EMP002", this query would fail because "EMP001" no longer exists.

### 2. **Foreign Key Constraint Issue** ⚠️
**Problem:** `employee_code` is referenced as a foreign key in multiple tables:
- `DebtCase.assigned_employee_code` → `User.employee_code`
- `CaseDelegation.delegated_by_employee_code` → `User.employee_code`
- `CaseDelegation.delegated_to_employee_code` → `User.employee_code`

Updating a primary key will **FAIL** if:
- Foreign key constraints exist
- Database doesn't have `ON UPDATE CASCADE` configured

### 3. **Duplicate Check Logic Issue** 🐛
**Problem:** The duplicate check used an OR condition that didn't properly distinguish between username and employee_code conflicts:

```javascript
// Old code - ambiguous error message
const checkConditions = [];
if (updateData.username) {checkConditions.push({ username: updateData.username });}
if (updateData.employee_code) {checkConditions.push({ employee_code: updateData.employee_code });}

duplicateUser = await userRepository.findOne({ where: checkConditions });
if (duplicateUser && duplicateUser.employee_code !== id) {
  throw new Error('Tên đăng nhập hoặc Mã nhân viên đã tồn tại.'); // Which one?
}
```

## Solution Implemented ✅

### Key Changes:

1. **Separate Duplicate Checks**
   - Username and employee_code are now checked independently
   - Provides specific error messages
   - Only checks if the value is actually changing

2. **Special Handling for Primary Key Updates**
   - Detects when employee_code is changing
   - Uses `repository.save()` instead of `repository.update()` for primary key changes
   - Logs warnings about primary key changes
   - Provides specific error message for foreign key constraint violations

3. **Two Update Paths**
   ```javascript
   if (isEmployeeCodeChanging) {
     // Special path: Use entity save for primary key update
     Object.assign(userToUpdate, updateData);
     return await userRepository.save(userToUpdate);
   } else {
     // Normal path: Use update for regular fields
     await userRepository.update({ employee_code: id }, updateData);
     return await userRepository.findOneBy({ employee_code: id });
   }
   ```

## Testing Recommendations

### Test Case 1: Update Without Changing Employee Code
```javascript
// Should work smoothly
updateUser('EMP001', { 
  fullname: 'New Name',
  dept: 'KHDN'
});
```

### Test Case 2: Update Employee Code (No Related Data)
```javascript
// Should work if no foreign key conflicts
updateUser('EMP001', { 
  employee_code: 'EMP999',
  fullname: 'New Name'
});
```

### Test Case 3: Update Employee Code (With Related Data)
```javascript
// Should fail with descriptive message if user has cases/delegations
updateUser('EMP001', { 
  employee_code: 'EMP999'
});
// Expected error: "Không thể thay đổi mã nhân viên vì có dữ liệu liên quan..."
```

### Test Case 4: Duplicate Employee Code
```javascript
// Should fail with specific error
updateUser('EMP001', { 
  employee_code: 'EMP002' // Already exists
});
// Expected error: "Mã nhân viên đã tồn tại."
```

### Test Case 5: Duplicate Username
```javascript
// Should fail with specific error
updateUser('EMP001', { 
  username: 'existing_user' // Already exists
});
// Expected error: "Tên đăng nhập đã tồn tại."
```

## Database Recommendations

### Option 1: Prevent Employee Code Changes (Recommended) ✅
Make employee_code immutable in the UI and remove it from updateData before processing:

```javascript
// In controller or service
const { employee_code, ...safeUpdateData } = updateData;
await userService.updateUser(id, safeUpdateData);
```

### Option 2: Enable CASCADE Updates (Database Level)
Add foreign key constraints with CASCADE:

```sql
ALTER TABLE debt_cases 
DROP CONSTRAINT IF EXISTS fk_assigned_employee,
ADD CONSTRAINT fk_assigned_employee 
  FOREIGN KEY (assigned_employee_code) 
  REFERENCES users(employee_code) 
  ON UPDATE CASCADE 
  ON DELETE RESTRICT;

ALTER TABLE case_delegations
DROP CONSTRAINT IF EXISTS fk_delegated_by,
ADD CONSTRAINT fk_delegated_by 
  FOREIGN KEY (delegated_by_employee_code) 
  REFERENCES users(employee_code) 
  ON UPDATE CASCADE 
  ON DELETE RESTRICT;

-- Repeat for all foreign key relationships
```

### Option 3: Use Surrogate Key (Major Refactor)
Change database schema to use auto-increment ID as primary key:

```javascript
// User entity
{
  id: { primary: true, generated: true },
  employee_code: { unique: true },
  // ...
}
```

## Current Behavior

✅ **What Works:**
- Updating any field except employee_code
- Updating employee_code when no related data exists
- Clear error messages for duplicate username/employee_code
- Proper validation before attempting updates

⚠️ **What May Fail:**
- Updating employee_code when user has:
  - Assigned debt cases
  - Delegations (as delegator or delegatee)
  
This will fail with error: "Không thể thay đổi mã nhân viên vì có dữ liệu liên quan..."

## Recommendation

**For production systems:** Employee codes should be **immutable identifiers**. Consider:
1. Removing the ability to edit employee_code from the UI
2. Or adding a prominent warning in the UI about the consequences
3. Or implementing a "soft" employee code change that creates a new user record and migrates relationships

The current implementation provides a safe failure mode with clear error messaging if conflicts occur.
