"use client";

export default function ProfileProgressBadge({ user, profile, userData, profileData, avatarPreview, existingDocuments }) {
  // Calculate completion - same logic as ProfileProgress
  const fields = {
    email: userData?.email || user?.email || "",
    firstname: userData?.firstname || user?.firstname || "",
    lastname: userData?.lastname || user?.lastname || "",
    username: userData?.username || user?.username || "",
    avatar: avatarPreview ? true : (user?.avatar ? true : false),
    address: profileData?.address || profile?.address || "",
    contact: profileData?.contact || profile?.contact || "",
    businessName: profileData?.businessName || profile?.businessName || "",
    gstIn: profileData?.gstIn || profile?.gstIn || "",
    panNo: profileData?.panNo || profile?.panNo || "",
    documents: existingDocuments?.length > 0 || (profile?.documents ? (Array.isArray(profile.documents) ? profile.documents.length > 0 : true) : false),
  };

  const totalFields = 11;
  let completedFields = 0;

  if (fields.email) completedFields++;
  if (fields.firstname) completedFields++;
  if (fields.lastname) completedFields++;
  if (fields.username) completedFields++;
  if (fields.avatar) completedFields++;
  if (fields.address) completedFields++;
  if (fields.contact) completedFields++;
  if (fields.businessName) completedFields++;
  if (fields.gstIn) completedFields++;
  if (fields.panNo) completedFields++;
  if (fields.documents) completedFields++;

  const percentage = Math.round((completedFields / totalFields) * 100);

  const getColor = () => {
    if (percentage === 100) return { border: '#16a34a', text: '#16a34a' };
    if (percentage >= 80) return { border: '#2563eb', text: '#2563eb' };
    if (percentage >= 50) return { border: '#eab308', text: '#eab308' };
    return { border: '#6b7280', text: '#6b7280' };
  };

  const colors = getColor();

  return (
    <div 
      className="absolute -bottom-1 -right-1 bg-background border-2 rounded-full px-2 py-0.5 text-xs font-bold shadow-sm"
      style={{ 
        borderColor: colors.border,
        color: colors.text
      }}
    >
      {percentage}%
    </div>
  );
}

