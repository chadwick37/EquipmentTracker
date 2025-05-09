import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Facebook, Instagram, Linkedin } from "lucide-react";
import { CompanySettings } from "@shared/schema";

// Define a custom User type with all the fields we need
// We'll extend the User type from schema but make fields optional where needed
import { User } from "@shared/schema";

type UserProfile = {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  jobTitle?: string;
  phone?: string | null;
  website?: string | null;
  storeAddress?: string | null;
};

interface EmailSignatureProps {
  includeSignature?: boolean;
  userId?: number; // Optional: if not provided, uses the current logged-in user
}

const EmailSignature = ({ includeSignature = true, userId }: EmailSignatureProps) => {
  const { user: authUser } = useAuth();
  // Cast the auth user to our UserProfile type
  const currentUser = authUser as UserProfile;
  
  // Use either the provided userId or the current user's id
  const userIdToUse = userId || currentUser?.id;
  
  // Query user data if userId is provided and different from current user
  const { data: userData, isLoading: isUserLoading } = useQuery<UserProfile>({
    queryKey: [userId && userId !== currentUser?.id ? `/api/users/${userId}` : null],
    enabled: !!userId && userId !== currentUser?.id,
  });
  
  // Use company settings for logo and social media links
  const { data: companyData, isLoading: isCompanyLoading } = useQuery<CompanySettings>({
    queryKey: ['/api/company'],
    enabled: includeSignature,
  });
  
  if (!includeSignature) return null;
  
  // If loading, show a minimal loading placeholder
  if (isUserLoading || isCompanyLoading) {
    return <div className="text-xs text-gray-400">Loading signature...</div>;
  }
  
  // Determine which user data to use and ensure it's typed correctly
  const user: UserProfile = userId && userId !== currentUser?.id ? userData as UserProfile : currentUser;
  
  if (!user) return null;
  
  // Format user's name 
  const userName = `${user.firstName} ${user.lastName}`;
  
  return (
    <div className="mt-6 border-t pt-4">
      <table cellPadding="0" cellSpacing="0" border={0} style={{ fontFamily: 'Arial, sans-serif', fontSize: '14px', lineHeight: '1.6' }}>
        <tbody>
          <tr>
            <td valign="top" style={{ verticalAlign: 'top', paddingRight: '15px' }}>
              {companyData?.logoUrl ? (
                <img 
                  src={companyData.logoUrl} 
                  alt={companyData.name || "Company Logo"} 
                  style={{ maxWidth: '100px', maxHeight: '60px' }} 
                />
              ) : (
                <div style={{ 
                  width: '80px', 
                  height: '40px', 
                  backgroundColor: '#F7D02C', 
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  fontSize: '18px',
                  color: '#000'
                }}>
                  {companyData?.name ? companyData.name.substring(0, 4).toUpperCase() : 'BRIM'}
                </div>
              )}
              
              {/* Social Media Links */}
              {(companyData?.facebookUrl || companyData?.instagramUrl || companyData?.linkedinUrl) && (
                <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
                  {companyData?.facebookUrl && (
                    <a href={companyData.facebookUrl} style={{ 
                      display: 'inline-block', 
                      width: '24px', 
                      height: '24px',
                      borderRadius: '50%',
                      backgroundColor: '#1877F2',
                      color: 'white',
                      textAlign: 'center',
                      lineHeight: '24px',
                      textDecoration: 'none'
                    }}>
                      f
                    </a>
                  )}
                  
                  {companyData?.linkedinUrl && (
                    <a href={companyData.linkedinUrl} style={{ 
                      display: 'inline-block', 
                      width: '24px', 
                      height: '24px',
                      borderRadius: '50%',
                      backgroundColor: '#0A66C2',
                      color: 'white',
                      textAlign: 'center',
                      lineHeight: '24px',
                      textDecoration: 'none'
                    }}>
                      in
                    </a>
                  )}
                  
                  {companyData?.instagramUrl && (
                    <a href={companyData.instagramUrl} style={{ 
                      display: 'inline-block', 
                      width: '24px', 
                      height: '24px',
                      borderRadius: '50%',
                      background: 'linear-gradient(45deg, #405DE6, #5851DB, #833AB4, #C13584, #E1306C, #FD1D1D)',
                      color: 'white',
                      textAlign: 'center',
                      lineHeight: '24px',
                      textDecoration: 'none'
                    }}>
                      ig
                    </a>
                  )}
                </div>
              )}
            </td>
            
            <td valign="top" style={{ verticalAlign: 'top', paddingLeft: '15px', borderLeft: '1px solid #eaeaea' }}>
              <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '3px', color: '#333' }}>
                {userName}
              </div>
              
              {user.jobTitle && (
                <div style={{ fontSize: '14px', color: '#666', marginBottom: '6px' }}>
                  {user.jobTitle}
                </div>
              )}
              
              {companyData?.name && (
                <div style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>
                  {companyData.name}
                </div>
              )}
              
              <div style={{ borderTop: '1px solid #eaeaea', margin: '6px 0', width: '100%', maxWidth: '300px' }}></div>
              
              {user.phone && (
                <div style={{ fontSize: '13px', margin: '2px 0', color: '#666' }}>
                  <span style={{ marginRight: '5px' }}>📞</span> 
                  <a href={`tel:${user.phone}`} style={{ color: '#2563EB', textDecoration: 'none' }}>
                    {user.phone}
                  </a>
                </div>
              )}
              
              <div style={{ fontSize: '13px', margin: '2px 0', color: '#666' }}>
                <span style={{ marginRight: '5px' }}>✉️</span>
                <a href={`mailto:${user.email}`} style={{ color: '#2563EB', textDecoration: 'none' }}>
                  {user.email}
                </a>
              </div>
              
              {user.website && (
                <div style={{ fontSize: '13px', margin: '2px 0', color: '#666' }}>
                  <span style={{ marginRight: '5px' }}>🌐</span>
                  <a href={user.website.startsWith('http') ? user.website : `https://${user.website}`} style={{ color: '#2563EB', textDecoration: 'none' }}>
                    {user.website.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              )}
              
              {user.storeAddress && (
                <div style={{ fontSize: '13px', margin: '2px 0', color: '#666' }}>
                  <span style={{ marginRight: '5px' }}>📍</span> {user.storeAddress}
                </div>
              )}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

// Function to convert the EmailSignature component to an HTML string
export const getEmailSignatureHtml = async (user: UserProfile, companyData: CompanySettings | null): Promise<string> => {
  if (!user) return '';
  
  const userName = `${user.firstName} ${user.lastName}`;
  const logoPlaceholder = `<div style="width:80px;height:40px;background-color:#F7D02C;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:18px;color:#000">
    ${companyData?.name ? companyData.name.substring(0, 4).toUpperCase() : 'BRIM'}
  </div>`;
  
  const socialLinks = [];
  
  if (companyData?.facebookUrl) {
    socialLinks.push(`
      <a href="${companyData.facebookUrl}" style="display:inline-block;width:24px;height:24px;border-radius:50%;background-color:#1877F2;color:white;text-align:center;line-height:24px;text-decoration:none;margin-right:8px">f</a>
    `);
  }
  
  if (companyData?.linkedinUrl) {
    socialLinks.push(`
      <a href="${companyData.linkedinUrl}" style="display:inline-block;width:24px;height:24px;border-radius:50%;background-color:#0A66C2;color:white;text-align:center;line-height:24px;text-decoration:none;margin-right:8px">in</a>
    `);
  }
  
  if (companyData?.instagramUrl) {
    socialLinks.push(`
      <a href="${companyData.instagramUrl}" style="display:inline-block;width:24px;height:24px;border-radius:50%;background:linear-gradient(45deg,#405DE6,#5851DB,#833AB4,#C13584,#E1306C,#FD1D1D);color:white;text-align:center;line-height:24px;text-decoration:none;">ig</a>
    `);
  }
  
  return `
    <div style="margin-top:20px;padding-top:20px;border-top:1px solid #eaeaea;">
      <table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;width:100%;max-width:550px">
        <tbody>
          <tr>
            <td valign="top" style="vertical-align:top;padding-right:15px">
              ${companyData?.logoUrl 
                ? `<img src="${companyData.logoUrl}" alt="${companyData.name || 'Company Logo'}" style="max-width:100px;max-height:60px;" />`
                : logoPlaceholder
              }
              
              ${socialLinks.length > 0 
                ? `<div style="margin-top:10px">${socialLinks.join('')}</div>` 
                : ''
              }
            </td>
            
            <td valign="top" style="vertical-align:top;padding-left:15px;border-left:1px solid #eaeaea">
              <div style="font-weight:bold;font-size:16px;margin-bottom:3px;color:#333">
                ${userName}
              </div>
              
              ${user.jobTitle 
                ? `<div style="font-size:14px;color:#666;margin-bottom:6px">${user.jobTitle}</div>` 
                : ''
              }
              
              ${companyData?.name 
                ? `<div style="font-size:14px;color:#666;margin-bottom:10px">${companyData.name}</div>` 
                : ''
              }
              
              <div style="border-top:1px solid #eaeaea;margin:6px 0;width:100%;max-width:300px"></div>
              
              ${user.phone 
                ? `<div style="font-size:13px;margin:2px 0;color:#666">
                    <span style="margin-right:5px">📞</span> 
                    <a href="tel:${user.phone}" style="color:#2563EB;text-decoration:none">${user.phone}</a>
                  </div>` 
                : ''
              }
              
              <div style="font-size:13px;margin:2px 0;color:#666">
                <span style="margin-right:5px">✉️</span>
                <a href="mailto:${user.email}" style="color:#2563EB;text-decoration:none">${user.email}</a>
              </div>
              
              ${user.website 
                ? `<div style="font-size:13px;margin:2px 0;color:#666">
                    <span style="margin-right:5px">🌐</span>
                    <a href="${user.website.startsWith('http') ? user.website : `https://${user.website}`}" style="color:#2563EB;text-decoration:none">${user.website.replace(/^https?:\/\//, '')}</a>
                  </div>` 
                : ''
              }
              
              ${user.storeAddress 
                ? `<div style="font-size:13px;margin:2px 0;color:#666">
                    <span style="margin-right:5px">📍</span> ${user.storeAddress}
                  </div>` 
                : ''
              }
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
};

export default EmailSignature;