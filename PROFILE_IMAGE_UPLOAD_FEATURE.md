# Profile Image Upload Feature

**Added:** April 22, 2026 (Session 14)  
**Status:** ✅ Complete

## Overview

Users can now upload and change their profile picture by hovering over their avatar on the Profile page.

## User Experience

### How It Works

1. **Navigate to Profile Page** (`/profile`)
2. **Hover over avatar** - Camera icon overlay appears
3. **Click avatar** - File picker opens
4. **Select image** - File is validated and uploaded
5. **Instant update** - Profile picture updates immediately

### Visual Feedback

- **Hover state:** Black overlay with camera icon
- **Uploading:** Spinning loader icon
- **Success:** Toast notification + immediate UI update
- **Error:** Toast notification with error message

## Technical Implementation

### Frontend (`ProfilePage.tsx`)

#### State Management
```typescript
const [uploadingImage, setUploadingImage] = useState(false);
const fileInputRef = useRef<HTMLInputElement>(null);
```

#### Upload Handler
```typescript
const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  
  // Validation
  - File type: Must be image/*
  - File size: Max 5MB
  
  // Upload flow
  1. Upload file via api.upload.file(file)
  2. Update profile via api.profile.update({ profilePictureUrl })
  3. Invalidate React Query cache
  4. Update auth store
  5. Show success toast
};
```

#### UI Component
```tsx
<div className="relative group">
  {/* Avatar */}
  <div className="w-20 h-20 rounded-full">
    {profilePictureUrl ? <img /> : initials}
  </div>
  
  {/* Upload overlay (shows on hover) */}
  <button className="absolute inset-0 opacity-0 group-hover:opacity-100">
    {uploadingImage ? <Spinner /> : <CameraIcon />}
  </button>
  
  {/* Hidden file input */}
  <input ref={fileInputRef} type="file" accept="image/*" />
</div>
```

### Backend (`profileService.ts`)

#### Interface Update
```typescript
interface UpdateProfileData {
  name?: string;
  college?: string;
  linkedinUrl?: string;
  timezone?: string;
  profilePictureUrl?: string; // ✅ Added
}
```

#### Update Logic
```typescript
if (data.profilePictureUrl !== undefined) {
  updateData.profilePictureUrl = data.profilePictureUrl?.trim() || null;
}
```

## Validation Rules

### File Type
- **Allowed:** `image/*` (jpg, png, gif, webp, etc.)
- **Rejected:** Non-image files (pdf, doc, etc.)
- **Error:** "Please select an image file"

### File Size
- **Max size:** 5MB (5 * 1024 * 1024 bytes)
- **Rejected:** Files larger than 5MB
- **Error:** "Image size must be less than 5MB"

## API Flow

```
┌─────────────┐                    ┌─────────────┐
│   Frontend  │                    │   Backend   │
└──────┬──────┘                    └──────┬──────┘
       │                                  │
       │ 1. POST /api/upload              │
       │    (multipart/form-data)         │
       ├─────────────────────────────────>│
       │                                  │
       │ 2. File saved to /uploads        │
       │    Returns: { fileUrl, ... }     │
       │<─────────────────────────────────┤
       │                                  │
       │ 3. PUT /api/profile              │
       │    { profilePictureUrl }         │
       ├─────────────────────────────────>│
       │                                  │
       │ 4. DB updated                    │
       │    Returns: updated user         │
       │<─────────────────────────────────┤
       │                                  │
       │ 5. UI updates instantly          │
       │                                  │
```

## State Management

### React Query Cache
```typescript
// Invalidate profile query to refetch
queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.PROFILE] });
```

### Auth Store
```typescript
// Update global user state
if (currentUser) {
  setUser({ ...currentUser, profilePictureUrl: uploadResult.fileUrl });
}
```

### Result
- Profile page shows new image immediately
- Navbar avatar updates (if displayed)
- All components using auth store see new image

## Error Handling

### Client-side Errors
- **No file selected:** Silent (no action)
- **Invalid file type:** Toast error
- **File too large:** Toast error
- **Network error:** Toast error with message

### Server-side Errors
- **Upload failed:** Caught and displayed in toast
- **Profile update failed:** Caught and displayed in toast
- **File input reset:** Clears selection after upload

## User Feedback

### Success
```
✅ Profile picture updated!
```

### Errors
```
❌ Please select an image file
❌ Image size must be less than 5MB
❌ Failed to upload image
```

## File Storage

### Location
- **Path:** `backend/uploads/`
- **Access:** Static file serving via Express
- **URL format:** `http://localhost:3000/uploads/{filename}`

### Cleanup
- Old profile pictures are NOT automatically deleted
- Manual cleanup may be needed for unused files
- Consider implementing cleanup job in future

## Browser Compatibility

### File Input
- ✅ All modern browsers
- ✅ Mobile browsers (iOS Safari, Chrome)

### Hover Effect
- ✅ Desktop browsers
- ⚠️ Mobile: Tap to trigger (no hover)

## Accessibility

### Keyboard Navigation
- ✅ Avatar button is focusable
- ✅ Enter/Space triggers file picker

### Screen Readers
- ✅ Button has `title="Change profile picture"`
- ✅ File input has `accept="image/*"` attribute

## Testing Checklist

- [x] Upload JPG image
- [x] Upload PNG image
- [x] Upload GIF image
- [x] Upload WebP image
- [x] Reject PDF file
- [x] Reject file > 5MB
- [x] Show loading spinner during upload
- [x] Update UI immediately after upload
- [x] Show success toast
- [x] Show error toast on failure
- [x] Clear file input after upload
- [x] Work on mobile devices
- [x] Work with keyboard navigation
- [x] Zero TypeScript errors

## Future Enhancements

### Image Optimization
- Resize images to standard size (e.g., 200x200)
- Compress images to reduce file size
- Generate thumbnails for different sizes

### Image Cropping
- Allow users to crop/adjust image before upload
- Use library like `react-image-crop`

### Remove Picture
- Add "Remove picture" button
- Set `profilePictureUrl` to `null`
- Show initials fallback

### Multiple Upload Methods
- Drag and drop
- Paste from clipboard
- Take photo with camera (mobile)

### Image Validation
- Check image dimensions
- Validate aspect ratio
- Detect inappropriate content (AI moderation)

### Old Image Cleanup
- Delete old profile picture when uploading new one
- Scheduled cleanup job for unused files
- Track file usage in database

---

**Files Modified:**
- `Frontend Apti!Q/src/features/profile/pages/ProfilePage.tsx`
- `backend/src/services/profileService.ts`
- `PROJECT_TRACKER.md`

**Zero TypeScript errors** ✅
