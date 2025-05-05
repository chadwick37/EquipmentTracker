import { useState } from "react";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Deal } from "@shared/schema";
import { formatCurrency, formatTimeAgo, getTypeColor } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import DealForm from "@/components/DealForm";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface StageData {
  count: number;
  deals: Deal[];
  amount: number;
}

interface DealsByStage {
  [key: string]: StageData;
}

export default function SalesPipeline() {
  const [timeframe, setTimeframe] = useState("last30");
  const { data: dashboardStats, isLoading } = useQuery({
    queryKey: ["/api/stats/dashboard"],
  });
  
  const { data: salespersons } = useQuery({
    queryKey: ["/api/salespersons"],
  });
  
  const handleUpdateDeal = async (id: number, data: Partial<Deal>) => {
    await apiRequest("PUT", `/api/deals/${id}`, data);
    queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
    queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
  };
  
  const dealsByStage: DealsByStage = dashboardStats?.dealsByStage || {};
  const stages = ['Lead', 'Contacted', 'Demo Scheduled', 'Proposal', 'Negotiation', 'Won', 'Lost'];
  
  if (isLoading) {
    return (
      <Card className="mb-6">
        <CardHeader className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-[#1E293B]">Sales Pipeline</h2>
            <div className="flex space-x-2">
              <Skeleton className="h-8 w-28" />
              <Skeleton className="h-8 w-20" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex space-x-6 overflow-x-auto pb-4">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="w-64 flex-shrink-0">
                <Skeleton className="h-10 w-full rounded-t-md" />
                <Skeleton className="h-8 w-full mt-1" />
                <div className="mt-4 space-y-3">
                  <Skeleton className="h-28 w-full rounded-md" />
                  <Skeleton className="h-28 w-full rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className="mb-6">
      <CardHeader className="p-6 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold text-[#1E293B]">Sales Pipeline</h2>
          <div className="flex space-x-2">
            <Button
              variant={timeframe === "last30" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setTimeframe("last30")}
            >
              Last 30 Days
            </Button>
            <Button
              variant={timeframe === "last90" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setTimeframe("last90")}
            >
              Last 90 Days
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6 overflow-x-auto">
        <div className="flex space-x-6 min-w-max">
          {stages.map((stage) => {
            const stageData = dealsByStage[stage] || { count: 0, deals: [], amount: 0 };
            
            // Determine header style based on stage
            let headerClass = "bg-gray-100";
            let countClass = "bg-primary text-white"; 
            
            if (stage === 'Won') {
              headerClass = "bg-green-100";
              countClass = "bg-secondary text-white";
            } else if (stage === 'Lost') {
              headerClass = "bg-red-100";
              countClass = "bg-red-500 text-white";
            }
            
            return (
              <div key={stage} className="w-64 flex-shrink-0">
                <div className={`${headerClass} rounded-t-md py-2 px-4 flex items-center justify-between`}>
                  <h3 className={`font-medium ${stage === 'Won' ? 'text-secondary' : stage === 'Lost' ? 'text-red-600' : 'text-[#1E293B]'}`}>
                    {stage}
                  </h3>
                  <span className={`${countClass} text-xs px-2 py-1 rounded-full`}>
                    {stageData.count}
                  </span>
                </div>
                <div className="bg-gray-50 p-3 text-sm text-gray-500 border-b border-gray-200">
                  <div className="flex justify-between">
                    <span>{stageData.count} Deal{stageData.count !== 1 ? 's' : ''}</span>
                    <span>{formatCurrency(stageData.amount)}</span>
                  </div>
                </div>
                <div className="mt-2 space-y-3">
                  {stageData.deals.slice(0, 3).map((deal) => (
                    <Dialog key={deal.id}>
                      <DialogTrigger asChild>
                        <div className="bg-white border border-gray-200 rounded-md shadow-sm p-4 cursor-pointer hover:shadow-md transition duration-150">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-medium text-[#1E293B]">{deal.title}</h4>
                              <p className="text-sm text-gray-500 mt-1">{deal.product}</p>
                            </div>
                            <span className="text-sm font-medium text-[#1E293B]">
                              {formatCurrency(deal.amount)}
                            </span>
                          </div>
                          <div className="mt-3 flex items-center justify-between">
                            <span className={`text-xs ${getTypeColor(deal.type || '')} px-2 py-1 rounded-full`}>
                              {deal.type}
                            </span>
                            <span className="text-xs text-gray-500">
                              {formatTimeAgo(deal.updatedAt)}
                            </span>
                          </div>
                        </div>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[600px]">
                        <DealForm
                          deal={deal}
                          onSubmit={(data) => handleUpdateDeal(deal.id, data)}
                          salespersons={salespersons || []}
                        />
                      </DialogContent>
                    </Dialog>
                  ))}
                  
                  {stageData.count > 3 && (
                    <Button variant="ghost" className="w-full text-sm text-primary">
                      Show {stageData.count - 3} more deals
                    </Button>
                  )}
                  
                  {stageData.count === 0 && (
                    <div className="p-4 text-center text-sm text-gray-500">
                      No deals in this stage
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
