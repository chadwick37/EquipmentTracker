import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { TrendingUpIcon } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: number;
  trendLabel?: string;
  iconBg?: string;
}

export default function MetricCard({
  title,
  value,
  icon,
  trend,
  trendLabel = "from last month",
  iconBg = "bg-blue-100",
}: MetricCardProps) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">{title}</p>
            <p className="text-2xl font-bold text-[#1E293B] mt-1">{value}</p>
          </div>
          <div className={`${iconBg} p-3 rounded-full`}>
            {icon}
          </div>
        </div>
        
        {trend !== undefined && (
          <div className="mt-4">
            <div className="flex items-center">
              <span className="text-green-500 flex items-center text-sm font-medium">
                <TrendingUpIcon className="h-4 w-4 mr-1" />
                {trend}%
              </span>
              <span className="text-xs text-gray-500 ml-2">{trendLabel}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
