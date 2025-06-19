import { useState, useRef, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PlusIcon, Settings2 } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { HotTable } from '@handsontable/react';
import { registerAllModules } from 'handsontable/registry';
import 'handsontable/dist/handsontable.full.min.css';
import { apiRequest } from "@/lib/queryClient";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

// Register Handsontable's modules
registerAllModules();

interface PersonData {
  id: number;
  company: string;
  contactName: string;
  email?: string;
  phone?: string;
  type: string;
  status: string;
  assignedTo?: number;
  createdAt: string;
}

// Define all available columns for people
const availableColumns = [
  { key: 'company', label: 'Company', width: 200 },
  { key: 'contactName', label: 'Contact Name', width: 150 },
  { key: 'email', label: 'Email', width: 200 },
  { key: 'phone', label: 'Phone', width: 120 },
  { key: 'type', label: 'Type', width: 120 },
  { key: 'status', label: 'Status', width: 100 },
  { key: 'assignedTo', label: 'Assigned To', width: 150 },
  { key: 'created', label: 'Created', width: 120 },
];

const defaultVisibleColumns = ['company', 'contactName', 'email', 'phone', 'type', 'status', 'assignedTo'];

export default function PeopleTable() {
  const hotTableRef = useRef(null);
  const queryClient = useQueryClient();
  const [visibleColumns, setVisibleColumns] = useState<string[]>(defaultVisibleColumns);
  
  const { data: people = [], isLoading, refetch } = useQuery<PersonData[]>({
    queryKey: ["/api/people"],
    refetchOnWindowFocus: true,
    refetchOnMount: true,
  });

  // Refetch data when component mounts to ensure fresh data
  useEffect(() => {
    refetch();
  }, [refetch]);
  
  const { data: salespersons = [] } = useQuery<Array<{id: number, name: string}>>({
    queryKey: ["/api/salespersons"],
  });

  // Mutation for updating people
  const updatePersonMutation = useMutation({
    mutationFn: async ({ id, ...updateData }: { id: number; [key: string]: any }) => {
      const response = await apiRequest('PATCH', `/api/people/${id}`, updateData);
      return response.json();
    },
    onSuccess: async (updatedPerson) => {
      // Invalidate all people-related queries including individual records
      await queryClient.invalidateQueries({ queryKey: ['/api/people'] });
      await queryClient.invalidateQueries({ queryKey: [`/api/people/${updatedPerson.id}`] });
      await queryClient.invalidateQueries({ queryKey: [`/api/people/${updatedPerson.id}/deals`] });
      await queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      // Force immediate refetch of current data
      await refetch();
    },
    onError: (error) => {
      console.error('Failed to update person:', error);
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
          const personId = hotInstance.getDataAtRowProp(row, 'id');
          const updateData: any = {};
          
          // Map column data property to API field
          switch (prop) {
            case 'company':
              updateData.company = newValue;
              break;
            case 'contactName':
              updateData.contactName = newValue;
              break;
            case 'email':
              updateData.email = newValue;
              break;
            case 'phone':
              updateData.phone = newValue;
              break;
            case 'type':
              updateData.type = newValue;
              break;
            case 'status':
              updateData.status = newValue;
              break;
            default:
              return; // Skip non-editable fields
          }
          
          updatePersonMutation.mutate({ id: personId, ...updateData });
        }
      }
    });
  };
  
  // Prepare data for Handsontable
  const tableData = useMemo(() => {
    if (!people.length) return [];
    
    return people.map((person) => {
      const assignedSalesperson = salespersons.find(s => s.id === person.assignedTo);
      
      return {
        id: person.id,
        company: person.company,
        contactName: person.contactName,
        email: person.email || '-',
        phone: person.phone || '-',
        type: person.type,
        status: person.status,
        assignedTo: assignedSalesperson ? assignedSalesperson.name : 'Unassigned',
        created: formatDate(person.createdAt)
      };
    });
  }, [people, salespersons]);

  // Force table re-render when data changes
  useEffect(() => {
    if (hotTableRef.current?.hotInstance && tableData.length > 0) {
      hotTableRef.current.hotInstance.loadData(tableData);
    }
  }, [tableData]);
  
  const columns = useMemo(() => {
    return availableColumns
      .filter(col => visibleColumns.includes(col.key))
      .map(col => {
        const baseConfig = {
          data: col.key,
          title: col.label,
          type: 'text',
          width: col.width,
        };

        // Special renderer for contactName column to make it clickable
        if (col.key === 'contactName') {
          return {
            ...baseConfig,
            renderer: function(instance: any, td: any, row: any, col: any, prop: any, value: any, cellProperties: any) {
              const personId = instance.getDataAtRowProp(row, 'id');
              td.innerHTML = `<a href="/people/${personId}" class="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer" data-person-id="${personId}">${value}</a>`;
              
              // Add click handler for SPA navigation
              const link = td.querySelector('a');
              if (link) {
                link.addEventListener('click', (e) => {
                  e.preventDefault();
                  window.history.pushState({}, '', `/people/${personId}`);
                  window.dispatchEvent(new PopStateEvent('popstate'));
                });
              }
              
              return td;
            }
          };
        }

        return baseConfig;
      });
  }, [visibleColumns]);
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
      data: 'status', 
      title: 'Status', 
      type: 'text', 
      width: 120,
      renderer: function(instance: any, td: any, row: any, col: any, prop: any, value: any, cellProperties: any) {
        let bgColor = 'bg-gray-100 text-gray-800';
        if (value === 'Lead') bgColor = 'bg-yellow-100 text-yellow-800';
        else if (value === 'Prospect') bgColor = 'bg-blue-100 text-blue-800';
        else if (value === 'Customer') bgColor = 'bg-green-100 text-green-800';
        else if (value === 'Inactive') bgColor = 'bg-red-100 text-red-800';
        
        td.innerHTML = `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${bgColor}">${value}</span>`;
        return td;
      }
    },
    { data: 'assignedTo', title: 'Assigned To', type: 'text', width: 150 },
    { data: 'created', title: 'Created', type: 'date', width: 120, dateFormat: 'MM/DD/YYYY' }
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
          <h1 className="text-2xl font-bold text-[#1E293B]">People</h1>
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
        <h1 className="text-2xl font-bold text-[#1E293B]">People</h1>
        <Link to="/people/new">
          <Button className="flex items-center gap-2">
            <PlusIcon className="h-4 w-4" />
            Add Person
          </Button>
        </Link>
      </div>
      
      <Card>
        <CardHeader className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-[#1E293B]">All People</h2>
            <div className="text-sm text-gray-500">
              Use column filters and sorting for advanced search
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {tableData.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No people found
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