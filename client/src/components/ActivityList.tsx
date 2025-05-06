import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime, formatTimeAgo } from "@/lib/utils";
import { CalendarClock, Mail, MessageCircle, Phone, FileText, Calendar } from "lucide-react";

interface Activity {
  id: number;
  type: string;
  title: string;
  description?: string;
  dealId: number;
  personId?: number;
  createdBy?: number;
  notifyOwner?: boolean;
  emailSent?: boolean;
  createdAt: string | Date;
  person?: {
    id: number;
    contactName: string;
    company?: string;
  };
  createdByName?: string;
}

interface ActivityListProps {
  activities: Activity[];
  showDealInfo?: boolean;
}

export default function ActivityList({ activities, showDealInfo = false }: ActivityListProps) {
  if (!activities || activities.length === 0) {
    return (
      <div className="text-center p-6 bg-gray-50 rounded-lg">
        <p className="text-muted-foreground">No activities recorded yet.</p>
      </div>
    );
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'Appointment':
        return <Calendar className="h-4 w-4" />;
      case 'Cold Call':
      case 'Phone Call':
        return <Phone className="h-4 w-4" />;
      case 'Voicemail':
        return <MessageCircle className="h-4 w-4" />;
      case 'Text Message':
        return <MessageCircle className="h-4 w-4" />;
      case 'Email':
        return <Mail className="h-4 w-4" />;
      case 'Note':
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'Appointment':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Cold Call':
      case 'Phone Call':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'Voicemail':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Text Message':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Email':
        return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'Note':
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="space-y-4">
      {activities.map((activity) => (
        <Card key={activity.id} className="overflow-hidden">
          <CardHeader className="pb-3">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Badge 
                    variant="outline" 
                    className={`${getActivityColor(activity.type)} font-medium px-2 py-0.5`}
                  >
                    <span className="flex items-center gap-1">
                      {getActivityIcon(activity.type)} {activity.type}
                    </span>
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    {formatTimeAgo(activity.createdAt)}
                  </span>
                </div>
                <CardTitle className="text-base font-medium">{activity.title}</CardTitle>
                {activity.person && (
                  <CardDescription>
                    Related to: {activity.person.contactName}
                    {activity.person.company ? ` (${activity.person.company})` : ''}
                  </CardDescription>
                )}
              </div>
              <div className="text-xs text-muted-foreground shrink-0">
                {formatDateTime(activity.createdAt)}
              </div>
            </div>
          </CardHeader>
          {activity.description && (
            <CardContent className="pt-0">
              <p className="text-sm whitespace-pre-wrap">{activity.description}</p>
            </CardContent>
          )}
          {activity.emailSent && activity.type === 'Email' && (
            <div className="bg-green-50 px-4 py-2 text-xs text-green-700 flex items-center gap-1">
              <Mail className="h-3 w-3" /> Email sent successfully
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}