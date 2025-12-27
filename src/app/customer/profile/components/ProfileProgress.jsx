"use client";

import { cn } from "@/lib/utils";

export default function ProfileProgress({ user, profile, userData, profileData, avatarPreview, existingDocuments }) {
  // Calculate completion based on filled fields
  const calculateCompletion = () => {
    const fields = {
      // User fields (5 total) - use form state if available
      email: userData?.email || user?.email || "",
      firstname: userData?.firstname || user?.firstname || "",
      lastname: userData?.lastname || user?.lastname || "",
      username: userData?.username || user?.username || "",
      avatar: avatarPreview ? true : (user?.avatar ? true : false),
      
      // Profile fields (6 total) - use form state if available
      address: profileData?.address || profile?.address || "",
      contact: profileData?.contact || profile?.contact || "",
      businessName: profileData?.businessName || profile?.businessName || "",
      gstIn: profileData?.gstIn || profile?.gstIn || "",
      panNo: profileData?.panNo || profile?.panNo || "",
      documents: existingDocuments?.length > 0 || (profile?.documents ? (Array.isArray(profile.documents) ? profile.documents.length > 0 : true) : false),
    };

    const totalFields = 11;
    let completedFields = 0;

    // Check each field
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
    return { percentage };
  };

  const { percentage } = calculateCompletion();

  // Get completion color
  const getProgressColor = () => {
    if (percentage === 100) return "stroke-green-600";
    if (percentage >= 80) return "stroke-blue-600";
    if (percentage >= 50) return "stroke-yellow-600";
    return "stroke-gray-400";
  };

  const progressColor = getProgressColor();
  
  // Calculate the circumference of the circle (2 * π * radius)
  // radius = 50 (half of 100px), so circumference = 2 * π * 50 = 314.16
  const circumference = 2 * Math.PI * 50; // radius of 50
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      {/* SVG for circular progress ring */}
      <svg
        className="transform -rotate-90 w-full h-full"
        width="120"
        height="120"
        viewBox="0 0 120 120"
      >
        {/* Background circle */}
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          className="text-gray-200 dark:text-gray-700"
        />
        {/* Progress circle */}
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={2 * Math.PI * 54}
          strokeDashoffset={2 * Math.PI * 54 - (percentage / 100) * (2 * Math.PI * 54)}
          className={cn("transition-all duration-500 ease-in-out", progressColor)}
        />
      </svg>
    </div>
  );
}
