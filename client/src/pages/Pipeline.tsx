import SalesPipeline from "@/components/SalesPipeline";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";

export default function Pipeline() {
  const [timeframe, setTimeframe] = useState("last30");
  const [userFilter, setUserFilter] = useState("all");
  
  const { data: salespersons, isLoading: isSalespersonsLoading } = useQuery({
    queryKey: ["/api/salespersons"],
  });
  
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-[#1E293B]">Sales Pipeline</h1>
        <div className="flex gap-3">
          <Select value={timeframe} onValueChange={setTimeframe}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Time period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="last30">Last 30 Days</SelectItem>
              <SelectItem value="last60">Last 60 Days</SelectItem>
              <SelectItem value="last90">Last 90 Days</SelectItem>
              <SelectItem value="thisYear">This Year</SelectItem>
            </SelectContent>
          </Select>
          
          {isSalespersonsLoading ? (
            <Skeleton className="h-10 w-[160px]" />
          ) : (
            <Select value={userFilter} onValueChange={setUserFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Filter by user" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Salespersons</SelectItem>
                {salespersons?.map((person) => (
                  <SelectItem key={person.id} value={person.id.toString()}>
                    {person.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>
      
      <SalesPipeline />
      
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-[#1E293B]">Pipeline Velocity</h2>
          </CardHeader>
          <CardContent className="p-6 h-80 flex items-center justify-center">
            <p className="text-gray-500">
              Pipeline velocity chart will be implemented here
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-[#1E293B]">Deal Conversion Rate</h2>
          </CardHeader>
          <CardContent className="p-6 h-80 flex items-center justify-center">
            <p className="text-gray-500">
              Deal conversion rate chart will be implemented here
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
