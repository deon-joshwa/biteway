## Summary

Adds "Fetch from URL" feature for admin image uploads. Users can now paste an external image URL (e.g., Google Images) and click "Fetch" to download, validate, and store the image in GridFS.

## Changes

### Backend
- **`server/src/services/uploadService.js`**: Added `fetchAndStoreImageFromUrl()` function that:
  - Fetches image from URL with 5-second timeout
  - Validates Content-Type (JPEG, PNG, WebP only)
  - Validates file size (max 2MB)
  - Stores in GridFS via existing `storeImage()`
  - Returns GridFS URL (`/api/uploads/{id}`)

- **`server/src/controllers/uploadController.js`**: Added `fetchImageFromUrl()` endpoint handler with URL validation

- **`server/src/routes/upload.routes.js`**: Added `POST /api/uploads/images/fetch` endpoint (admin/staff only)

### Frontend
- **`client/src/services/uploadApi.js`**: Added `fetchImageFromUrl()` function
- **`client/src/pages/Admin.jsx`**: 
  - Added `handleFetchImage()` function
  - Added "Fetch" button next to Image URL input for both restaurant and food forms
  - Button disabled when no URL entered or busy

### Validation
- URL must be valid HTTP/HTTPS
- Content-Type must be JPEG, PNG, or WebP
- File size max 2MB
- 5-second fetch timeout
- Proper error handling with user-friendly messages

## Testing
- Client tests: 46/46 pass
- Server tests: 137/137 pass
- Client lint: 0 errors
- Server lint: 0 errors
- Client build: Success
- Server tests: 137/137 pass