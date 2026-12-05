# Profile Image Upload - User Guide

## How to Change Your Profile Picture

### Step 1: Navigate to Profile
Click on your profile or navigate to `/profile`

### Step 2: Hover Over Avatar
Move your mouse over your profile picture

```
┌─────────────────────────────────────┐
│                                     │
│   Before Hover:                     │
│   ┌──────────┐                      │
│   │    AB    │  ← Your initials     │
│   │          │     or current       │
│   └──────────┘     profile pic      │
│                                     │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│                                     │
│   On Hover:                         │
│   ┌──────────┐                      │
│   │    📷    │  ← Camera icon       │
│   │  Upload  │     appears          │
│   └──────────┘                      │
│                                     │
└─────────────────────────────────────┘
```

### Step 3: Click to Upload
Click on the avatar to open file picker

### Step 4: Select Image
Choose an image file from your computer

**Supported formats:**
- ✅ JPG/JPEG
- ✅ PNG
- ✅ GIF
- ✅ WebP
- ✅ SVG
- ❌ PDF, DOC, etc. (not supported)

**Size limit:** 5MB maximum

### Step 5: Wait for Upload
A spinning loader appears while uploading

```
┌─────────────────────────────────────┐
│                                     │
│   Uploading:                        │
│   ┌──────────┐                      │
│   │    ⟳     │  ← Spinning loader   │
│   │          │                      │
│   └──────────┘                      │
│                                     │
└─────────────────────────────────────┘
```

### Step 6: Success!
Your profile picture updates immediately

```
┌─────────────────────────────────────┐
│                                     │
│   Success:                          │
│   ┌──────────┐                      │
│   │  [Photo] │  ← Your new photo    │
│   │          │                      │
│   └──────────┘                      │
│                                     │
│   ✅ Profile picture updated!       │
│                                     │
└─────────────────────────────────────┘
```

## Mobile Instructions

### On Mobile Devices
1. **Tap** on your avatar (no hover needed)
2. Camera icon appears briefly
3. File picker opens
4. Select image from gallery or take photo
5. Wait for upload
6. Done!

## Troubleshooting

### "Please select an image file"
**Problem:** You selected a non-image file (PDF, DOC, etc.)  
**Solution:** Select a JPG, PNG, GIF, or WebP file

### "Image size must be less than 5MB"
**Problem:** Your image file is too large  
**Solution:** 
- Compress the image using online tools
- Choose a smaller image
- Resize the image before uploading

### "Failed to upload image"
**Problem:** Network error or server issue  
**Solution:**
- Check your internet connection
- Try again in a few seconds
- If problem persists, contact support

### Image doesn't appear
**Problem:** Upload succeeded but image not showing  
**Solution:**
- Refresh the page
- Clear browser cache
- Check if image URL is valid

## Tips for Best Results

### Image Quality
- **Recommended size:** 400x400 pixels or larger
- **Aspect ratio:** Square (1:1) works best
- **File size:** Under 1MB for faster loading

### Image Content
- Use a clear, well-lit photo
- Face should be visible and centered
- Avoid busy backgrounds
- Professional photos work best

### File Formats
- **Best:** PNG (transparent background)
- **Good:** JPG (smaller file size)
- **Avoid:** GIF (unless animated needed)

## Privacy & Security

### Where is my image stored?
- Images are stored on the AptIQ server
- Accessible via public URL
- Not encrypted (standard web practice)

### Who can see my profile picture?
- All users on the platform
- Visible on leaderboards, class lists, etc.
- Cannot be made private

### Can I remove my picture?
- Currently: No direct "remove" button
- Workaround: Upload a blank/default image
- Future: Remove button will be added

## Keyboard Shortcuts

### Desktop
- **Tab** - Navigate to avatar
- **Enter/Space** - Open file picker
- **Esc** - Cancel file picker

### Screen Readers
- Avatar button announces: "Change profile picture"
- Upload status announced during upload
- Success/error messages announced

## Technical Details

### Upload Process
1. File selected from device
2. Validated (type & size)
3. Uploaded to `/api/upload`
4. Saved to `backend/uploads/`
5. Profile updated with new URL
6. UI refreshes automatically

### File Naming
- Original filename preserved
- Unique identifier added (timestamp)
- Example: `profile-1234567890-photo.jpg`

### Caching
- Browser may cache old image
- Hard refresh (Ctrl+F5) clears cache
- New uploads bypass cache automatically

## FAQ

### Q: Can I upload multiple images?
**A:** No, only one profile picture at a time.

### Q: Can I crop the image?
**A:** Not yet. Crop before uploading or use photo editing software.

### Q: What happens to my old picture?
**A:** It remains on the server but is no longer linked to your profile.

### Q: Can I use an animated GIF?
**A:** Yes, but it may not animate in all places (depends on browser).

### Q: Is there a "remove picture" option?
**A:** Not yet. This feature will be added in a future update.

### Q: Can I upload from a URL?
**A:** Not yet. You must upload from your device.

### Q: Does it work on all browsers?
**A:** Yes, all modern browsers (Chrome, Firefox, Safari, Edge).

### Q: Can I use my webcam?
**A:** On mobile, yes (via camera option). On desktop, not directly.

## Examples

### Good Profile Pictures ✅
- Clear headshot
- Professional photo
- Well-lit selfie
- Company logo (for organizations)
- Avatar/illustration

### Poor Profile Pictures ❌
- Blurry or pixelated
- Too dark or overexposed
- Group photo (hard to identify you)
- Inappropriate content
- Text-only image

## Support

If you encounter issues:
1. Check this guide first
2. Try refreshing the page
3. Clear browser cache
4. Try a different browser
5. Contact support with:
   - Browser name & version
   - Error message (if any)
   - Screenshot of issue

---

**Feature added:** April 22, 2026  
**Last updated:** April 22, 2026  
**Version:** 1.0
