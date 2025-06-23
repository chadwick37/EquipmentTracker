import { useState, useRef, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PlusIcon, Settings2 } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/queryClient";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { SavedViewsManager } from "@/components/SavedViewsManager";
import type { SavedTableView } from "@shared/schema";
import $ from 'jquery';
import 'datatables.net';
import 'datatables.net-dt/css/dataTables.dataTables.css';

// Simple debounce utility
function debounce<T extends (...args: any[]) => any>(func: T, wait: number): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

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
  const tableRef = useRef<HTMLTableElement>(null);
  const dataTableRef = useRef<any>(null);
  const queryClient = useQueryClient();
  const isInitialized = useRef(false); // Track if we've loaded saved state
  const defaultVisibleColumns = ['company', 'contactName', 'email', 'phone', 'assignedTo', 'created'];
  const [visibleColumns, setVisibleColumns] = useState<string[]>(defaultVisibleColumns);
  const [columnFilters, setColumnFilters] = useState<Record<string, any>>({});
  const [currentPage, setCurrentPage] = useState(0);
  const [pageLength, setPageLength] = useState(25);
  const [sorting, setSorting] = useState<{ column: string; direction: 'asc' | 'desc' }[]>([]);

  // Load saved table state
  const { data: savedState } = useQuery({
    queryKey: ["/api/table-state/people"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/table-state/people");
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      console.log("Loading saved table state:", data);
      return data;
    },
    refetchOnWindowFocus: false,
  });

  // Save table state mutation
  const saveStateMutation = useMutation({
    mutationFn: async (state: any) => {
      const res = await apiRequest("POST", "/api/table-state", state);
      return await res.json();
    },
    onError: (error) => {
      console.warn('Failed to save table state:', error);
    }
  });

  // Apply saved state when loaded - only set initial state once
  useEffect(() => {
    if (savedState && !isInitialized.current) {
      console.log('Loading saved table state:', savedState);
      const columns = savedState.visibleColumns?.length > 0 ? savedState.visibleColumns : defaultVisibleColumns;
      setVisibleColumns(columns);
      setColumnFilters(savedState.filters || {});
      isInitialized.current = true; // Prevent repeated initialization
    }
  }, [savedState, defaultVisibleColumns]);

  const handleLoadView = (view: SavedTableView) => {
    console.log('Loading view:', view.name, 'with filters:', view.filters);
    
    // Update state first - this will trigger table reinitialization
    setVisibleColumns(view.visibleColumns);
    setColumnFilters(view.filters || {});
    
    // Apply filters after a short delay to ensure table is reinitialized
    setTimeout(() => {
      if (dataTableRef.current && view.filters && Object.keys(view.filters).length > 0) {
        console.log('Applying saved view filters:', view.filters);
        
        // Apply filters to input elements and DataTable columns
        Object.entries(view.filters).forEach(([columnKey, filterValue]: [string, any]) => {
          const columnIndex = view.visibleColumns.indexOf(columnKey);
          if (columnIndex !== -1 && filterValue) {
            // Set the input value
            $(tableRef.current!).find(`thead input:eq(${columnIndex})`).val(filterValue);
            
            // Apply filter to DataTable column
            dataTableRef.current.column(columnIndex).search(filterValue);
          }
        });
        
        // Redraw the table
        dataTableRef.current.draw();
        console.log('Saved view filters applied successfully');
      }
    }, 500); // Increased delay to ensure table is fully initialized
  };

  const getCurrentFilters = () => {
    const filters: Record<string, any> = {};
    
    if (dataTableRef.current && tableRef.current) {
      console.log("Getting current filters from DataTable");
      try {
        // Get filter values from the input elements in the table headers
        $(tableRef.current).find('thead input').each(function(index) {
          const filterValue = $(this).val() as string;
          const columnKey = visibleColumns[index];
          
          if (filterValue && columnKey) {
            filters[columnKey] = filterValue;
          }
        });
      } catch (error) {
        console.warn("Error getting filter conditions:", error);
      }
    }
    
    console.log("Current filters captured:", filters);
    return filters;
  };

  const getCurrentSorting = () => {
    if (dataTableRef.current) {
      try {
        const orderInfo = dataTableRef.current.order();
        return orderInfo.map(([columnIndex, direction]: [number, string]) => ({
          column: visibleColumns[columnIndex] || '',
          direction: direction as 'asc' | 'desc'
        }));
      } catch (error) {
        console.warn('Error getting sorting info:', error);
      }
    }
    return [];
  };

  const getCurrentPagination = () => {
    if (dataTableRef.current) {
      try {
        const pageInfo = dataTableRef.current.page.info();
        return {
          currentPage: pageInfo.page,
          pageLength: pageInfo.length
        };
      } catch (error) {
        console.warn('Error getting pagination info:', error);
      }
    }
    return { currentPage: 0, pageLength: 25 };
  };

  const saveCurrentState = () => {
    // Don't save if the table is not ready
    if (!dataTableRef.current || visibleColumns.length === 0) {
      return;
    }
    
    const currentFilters = getCurrentFilters();
    
    // Get current pagination from DataTable
    const dtInfo = dataTableRef.current.page.info();
    const currentPagination = {
      currentPage: dtInfo.page,
      pageLength: dtInfo.length
    };
    
    console.log('Manually saving table state:', {
      tableType: 'people',
      visibleColumns,
      filters: currentFilters,
      pagination: currentPagination,
      sorting
    });
    
    saveStateMutation.mutate({
      tableType: 'people',
      visibleColumns,
      filters: currentFilters,
      pagination: currentPagination,
      sorting
    });
  };

  // Removed automatic save to prevent focus loss - only manual saves now
  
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

  // Initialize DataTable when data changes
  useEffect(() => {
    if (tableRef.current && tableData.length > 0 && visibleColumns.length > 0) {
      // Destroy existing DataTable if it exists
      if (dataTableRef.current) {
        try {
          dataTableRef.current.destroy();
          dataTableRef.current = null;
        } catch (error) {
          console.warn("Error destroying DataTable:", error);
        }
      }

      // Clear the table HTML to prevent DOM conflicts
      $(tableRef.current).empty();

      dataTableRef.current = $(tableRef.current).DataTable({
        data: tableData,
        columns: visibleColumns.map(colKey => {
          const col = availableColumns.find(c => c.key === colKey);
          return {
            title: col?.label || colKey,
            data: colKey,
            width: col?.width ? `${col.width}px` : undefined,
            render: (data: any, type: string, row: any) => {
              // Special rendering for different column types
              if ((colKey === 'contactName' || colKey === 'company') && data) {
                return `<a href="/people/${row.id}" class="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer">${data}</a>`;
              }
              return data || '';
            }
          };
        }),
        pageLength: pageLength,
        displayStart: currentPage * pageLength,
        order: sorting.map(sort => {
          const columnIndex = visibleColumns.indexOf(sort.column);
          return columnIndex !== -1 ? [columnIndex, sort.direction] : null;
        }).filter(Boolean),
        responsive: true,
        dom: 'frtip',
        scrollX: true,
        initComplete: function() {
          // Add individual column filters
          this.api().columns().every(function(index) {
            const column = this;
            const title = column.header().textContent;
            
            const input = document.createElement('input');
            input.placeholder = `Filter ${title}`;
            input.className = 'w-full px-2 py-1 text-sm border border-gray-300 rounded';
            
            // Set initial filter value if exists
            const columnName = visibleColumns[index];
            if (columnFilters[columnName]) {
              input.value = columnFilters[columnName];
              column.search(columnFilters[columnName]);
            }
            
            $(input).on('keyup change clear', function() {
              const inputValue = (this as HTMLInputElement).value;
              if (column.search() !== inputValue) {
                column.search(inputValue).draw();
                // Update our filters state immediately but debounce the save
                setColumnFilters(prev => ({
                  ...prev,
                  [columnName]: inputValue
                }));
                debouncedSaveState();
              }
            });
            
            $(column.header()).append($('<div>').append(input));
          });
          
          // Apply initial draw if we have filters
          if (Object.keys(columnFilters).length > 0) {
            this.api().draw();
          }
        }
      });

      // Add event listeners for state changes (removed to prevent cascading saves)
      // Pagination and sorting changes will be captured when user manually saves or navigates

      // Handle row clicks for navigation
      $(tableRef.current).on('click', 'a', function(e) {
        e.preventDefault();
        const href = $(this).attr('href');
        if (href) {
          window.history.pushState({}, '', href);
          window.dispatchEvent(new PopStateEvent('popstate'));
        }
      });
    }

    return () => {
      if (dataTableRef.current) {
        dataTableRef.current.destroy();
        dataTableRef.current = null;
      }
    };
  }, [tableData, visibleColumns, pageLength, currentPage, sorting, columnFilters]);

  // Don't auto-save on column changes to prevent loops
  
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
        <div className="flex gap-2">
          <SavedViewsManager 
            tableType="people"
            currentColumns={visibleColumns}
            currentFilters={getCurrentFilters()}
            onLoadView={handleLoadView}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Settings2 className="mr-2 h-4 w-4" />
                Add/Remove Columns
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 z-[9999]">
              <DropdownMenuLabel>Select Columns</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {availableColumns.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.key}
                  checked={visibleColumns.includes(column.key)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setVisibleColumns([...visibleColumns, column.key]);
                    } else {
                      setVisibleColumns(visibleColumns.filter(col => col !== column.key));
                    }
                  }}
                  onSelect={(e) => e.preventDefault()}
                >
                  {column.label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Link to="/people/new">
            <Button className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white">
              <PlusIcon className="mr-2 h-4 w-4" />
              Add Person
            </Button>
          </Link>
        </div>
      </div>
      
      <Card>
        <CardHeader className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-[#1E293B]">All People</h2>
            <div className="flex gap-2 items-center">
              <div className="text-sm text-gray-500">
                Use column filters and sorting for advanced search
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  // Manual save current state
                  if (dataTableRef.current) {
                    saveCurrentState();
                  }
                }}
              >
                Save Filters
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {tableData.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No people found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table 
                ref={tableRef} 
                className="display nowrap w-full"
                style={{ width: '100%' }}
              >
                <thead>
                  <tr>
                    {visibleColumns.map(colKey => {
                      const col = availableColumns.find(c => c.key === colKey);
                      return (
                        <th key={colKey} style={{ width: col?.width ? `${col.width}px` : undefined }}>
                          {col?.label || colKey}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {/* DataTable will populate this */}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}