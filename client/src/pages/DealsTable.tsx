import { useState, useRef, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PlusIcon } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Deal } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { HotTable } from '@handsontable/react';
import { registerAllModules } from 'handsontable/registry';
import 'handsontable/dist/handsontable.full.min.css';
import { apiRequest } from "@/lib/queryClient";

// Register Handsontable's modules
registerAllModules();

export default function DealsTable() {
  const hotTableRef = useRef(null);
  const queryClient = useQueryClient();
  
  const { data: deals = [], isLoading, refetch } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
    refetchOnWindowFocus: true,
    refetchOnMount: true,
  });

  // Refetch data when component mounts to ensure fresh data
  useEffect(() => {
    refetch();
  }, [refetch]);
  
  const { data: salespersons = [] } = useQuery<any[]>({
    queryKey: ["/api/salespersons"],
  });

  // Mutation for updating deals
  const updateDealMutation = useMutation({
    mutationFn: async ({ id, ...updateData }: { id: number; [key: string]: any }) => {
      const response = await apiRequest('PATCH', `/api/deals/${id}`, updateData);
      return response.json();
    },
    onSuccess: async (updatedDeal) => {
      // Invalidate all deal-related queries including individual records
      await queryClient.invalidateQueries({ queryKey: ['/api/deals'] });
      await queryClient.invalidateQueries({ queryKey: [`/api/deals/${updatedDeal.id}`] });
      await queryClient.invalidateQueries({ queryKey: [`/api/deals/${updatedDeal.id}/people-with-details`] });
      await queryClient.invalidateQueries({ queryKey: [`/api/deals/${updatedDeal.id}/activities`] });
      await queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      // Force immediate refetch of current data
      await refetch();
    },
    onError: (error) => {
      console.error('Failed to update deal:', error);
      // Revert the table data on error
      hotTableRef.current?.hotInstance?.render();
    },
  });

  // Handle cell changes
  const handleAfterChange = (changes: any) => {
    if (!changes) return;
    
    changes.forEach(([row, prop, oldValue, newValue]: any) => {
      if (oldValue !== newValue && newValue !== null) {
        const hotInstance = hotTableRef.current?.hotInstance;
        if (hotInstance) {
          const dealId = hotInstance.getDataAtRowProp(row, 'id');
          const updateData: any = {};
          
          // Map column data property to API field
          switch (prop) {
            case 'title':
              updateData.title = newValue;
              break;
            case 'product':
              updateData.product = newValue;
              break;
            case 'value':
              // Convert currency string back to number
              const numericValue = parseFloat(newValue.replace(/[$,]/g, ''));
              updateData.amount = isNaN(numericValue) ? 0 : numericValue;
              break;
            case 'type':
              updateData.type = newValue;
              break;
            case 'stage':
              updateData.stage = newValue;
              break;
            default:
              return; // Skip non-editable fields
          }
          
          updateDealMutation.mutate({ id: dealId, ...updateData });
        }
      }
    });
  };
  
  // Prepare data for Handsontable
  const tableData = useMemo(() => {
    if (!deals.length) return [];
    
    return deals.map((deal: Deal) => {
      const assignedSalesperson = salespersons.find(s => s.id === deal.assignedTo);
      
      return {
        id: deal.id,
        title: deal.title,
        product: deal.product,
        value: deal.amount ? formatCurrency(deal.amount) : '$0',
        type: deal.type || '',
        stage: deal.stage,
        assignedTo: assignedSalesperson ? assignedSalesperson.name : 'Unassigned',
        created: formatDate(deal.createdAt),
        updated: formatDate(deal.updatedAt)
      };
    });
  }, [deals, salespersons]);

  // Force table re-render when data changes
  useEffect(() => {
    if (hotTableRef.current?.hotInstance && tableData.length > 0) {
      hotTableRef.current.hotInstance.loadData(tableData);
    }
  }, [tableData]);
  
  const columns = useMemo(() => [
    { 
      data: 'title', 
      title: 'Deal',
      type: 'text',
      width: 200,
      renderer: function(instance: any, td: any, row: any, col: any, prop: any, value: any, cellProperties: any) {
        const dealId = instance.getDataAtRowProp(row, 'id');
        td.innerHTML = `<a href="/deals/${dealId}" class="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer" data-deal-id="${dealId}">${value}</a>`;
        
        // Add click handler for SPA navigation
        const link = td.querySelector('a');
        if (link) {
          link.addEventListener('click', (e) => {
            e.preventDefault();
            window.history.pushState({}, '', `/deals/${dealId}`);
            window.dispatchEvent(new PopStateEvent('popstate'));
          });
        }
        
        return td;
      }
    },
    { data: 'product', title: 'Product', type: 'text', width: 180 },
    { data: 'value', title: 'Value', type: 'text', width: 120 },
    { 
      data: 'type', 
      title: 'Type', 
      type: 'text', 
      width: 120,
      renderer: function(instance: any, td: any, row: any, col: any, prop: any, value: any, cellProperties: any) {
        if (value) {
          td.innerHTML = `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">${value}</span>`;
        } else {
          td.innerHTML = '';
        }
        return td;
      }
    },
    { 
      data: 'stage', 
      title: 'Stage', 
      type: 'text', 
      width: 140,
      renderer: function(instance: any, td: any, row: any, col: any, prop: any, value: any, cellProperties: any) {
        let bgColor = 'bg-gray-100 text-gray-800';
        if (value === 'Qualified') bgColor = 'bg-blue-100 text-blue-800';
        else if (value === 'Proposal') bgColor = 'bg-yellow-100 text-yellow-800';
        else if (value === 'Negotiation') bgColor = 'bg-orange-100 text-orange-800';
        else if (value === 'Closed Won') bgColor = 'bg-green-100 text-green-800';
        else if (value === 'Closed Lost') bgColor = 'bg-red-100 text-red-800';
        
        td.innerHTML = `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${bgColor}">${value}</span>`;
        return td;
      }
    },
    { data: 'assignedTo', title: 'Assigned To', type: 'text', width: 150 },
    { data: 'created', title: 'Created', type: 'date', width: 120, dateFormat: 'MM/DD/YYYY' },
    { data: 'updated', title: 'Updated', type: 'date', width: 120, dateFormat: 'MM/DD/YYYY' }
  ], []);
  
  const settings = useMemo(() => ({
    data: tableData,
    columns: columns,
    colHeaders: true,
    rowHeaders: true,
    width: '100%',
    height: 500,
    licenseKey: 'non-commercial-and-evaluation',

    stretchH: 'all' as const,
    autoWrapRow: true,
    autoWrapCol: true,
    filters: true,
    dropdownMenu: ['filter_by_condition', 'filter_by_value', 'filter_action_bar'],
    columnSorting: {
      indicator: true,
      headerAction: true,
      compareFunctionFactory: function(sortOrder: string, columnMeta: any) {
        return function(value: any, nextValue: any) {
          if (sortOrder === 'desc') {
            return nextValue.localeCompare ? nextValue.localeCompare(value) : nextValue - value;
          }
          return value.localeCompare ? value.localeCompare(nextValue) : value - nextValue;
        };
      }
    },
    contextMenu: false,
    manualRowResize: true,
    manualColumnResize: true,
    search: true,
    afterChange: handleAfterChange,
  }), [tableData, columns, handleAfterChange]);
  
  if (isLoading) {
    return (
      <div>
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-[#1E293B]">Deals</h1>
          <Skeleton className="h-10 w-28" />
        </div>
        
        <Card>
          <CardHeader className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <Skeleton className="h-6 w-48" />
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <Skeleton className="h-96 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }
  
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-[#1E293B]">Deals</h1>
        <Link to="/deals/new">
          <Button className="flex items-center gap-2">
            <PlusIcon className="h-4 w-4" />
            Add Deal
          </Button>
        </Link>
      </div>
      
      <Card>
        <CardHeader className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-[#1E293B]">All Deals</h2>
            <div className="text-sm text-gray-500">
              Use column filters and sorting for advanced search
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {tableData.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No deals found
            </div>
          ) : (
            <div className="handsontable-container">
              <HotTable
                ref={hotTableRef}
                settings={settings}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}