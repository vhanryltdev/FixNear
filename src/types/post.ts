// Professional post data model for activity feed
export interface ProfessionalPost {
  id: string;
  providerId: string; // references a ServiceProvider id
  title: string; // e.g., 'Completed Project'
  description: string;
  imageUrl: string; // URL or base64 data URI for a project picture
  date: string; // display-friendly date string
  providerName?: string;
  providerInitials?: string;
  providerAvatarColor?: string;
  providerAvatarUrl?: string;
  providerSpecialization?: string;
  likeCount?: number;
  commentCount?: number;
  category?: string;
}
