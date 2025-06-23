import { useState, useRef, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PlusIcon, Settings2 } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Deal } from "@shared/schema";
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

// Define all available columns for deals
const dealColumns = [
  { key: 'title', label: 'Deal', width: 200 },
  { key: 'product', label: 'Product', width: 150 },
  { key: 'value', label: 'Value', width: 120 },
  { key: 'type', label: 'Type', width: 120 },
  { key: 'stage', label: 'Stage', width: 120 },
  { key: 'assignedTo', label: 'Assigned To', width: 150 },
  { key: 'created', label: 'Created', width: 120 },
  { key: 'updated', label: 'Updated', width: 120 },
];

const peopleColumns = [
  { key: 'primaryContact', label: 'Primary Contact', width: 150 },
  { key: 'primaryCompany', label: 'Primary Company', width: 150 },
  { key: 'primaryEmail', label: 'Primary Email', width: 200 },
  { key: 'primaryPhone', label: 'Primary Phone', width: 130 },
  { key: 'allContacts', label: 'All Contacts', width: 200 },
];

const availableColumns = [...dealColumns, ...peopleColumns];

const defaultVisibleColumns = ['title', 'product', 'value', 'stage', 'assignedTo', 'created'];

export default function DealsTable() {
  const tableRef = useRef<HTMLTableElement>(null);
  const dataTableRef = useRef<any>(null);
  const queryClient = useQueryClient();
  const defaultVisibleColumns = ['title', 'product', 'value', 'stage', 'assignedTo', 'created'];
  const [visibleColumns, setVisibleColumns] = useState<string[]>(defaultVisibleColumns);
  const [columnFilters, setColumnFilters] = useState<Record<string, any>>({});
  const [currentPage, setCurrentPage] = useState(0);
  const [pageLength, setPageLength] = useState(25);
  const [sorting, setSorting] = useState<{ column: string; direction: 'asc' | 'desc' }[]>([]);

  // Load saved table state
  const { data: savedState } = useQuery({
    queryKey: ["/api/table-state/deals"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/table-state/deals");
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

  // Apply saved state when loaded
  useEffect(() => {
    if (savedState) {
      console.log('Loading saved table state:', savedState);
      const columns = savedState.visibleColumns?.length > 0 ? savedState.visibleColumns : defaultVisibleColumns;
      setVisibleColumns(columns);
      setColumnFilters(savedState.filters || {});
      setCurrentPage(savedState.pagination?.currentPage || 0);
      setPageLength(savedState.pagination?.pageLength || 25);
      setSorting(savedState.sorting || []);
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
    
    if (dataTableRef.current) {
      try {
        // Get search values from each column
        visibleColumns.forEach((column, index) => {
          const searchValue = dataTableRef.current.column(index).search();
          if (searchValue && searchValue.trim() !== '') {
            filters[column] = searchValue.trim();
          }
        });
        
        // Also get global search
        const globalSearch = dataTableRef.current.search();
        if (globalSearch && globalSearch.trim() !== '') {
          filters['_global'] = globalSearch.trim();
        }
        
        console.log('Current filters captured:', filters);
      } catch (error) {
        console.warn('Error getting filter conditions:', error);
      }
    }
    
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
    const currentFilters = getCurrentFilters();
    const currentSorting = getCurrentSorting();
    const currentPagination = getCurrentPagination();
    
    const state = {
      tableType: 'deals',
      visibleColumns,
      filters: currentFilters,
      pagination: currentPagination,
      sorting: currentSorting
    };
    
    console.log('Saving table state:', state);
    saveStateMutation.mutate(state);
  };

  // Debounced save state function
  const debouncedSaveState = useMemo(() => {
    let timeoutId: NodeJS.Timeout;
    return () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(saveCurrentState, 1000); // Save after 1 second of inactivity
    };
  }, [visibleColumns, saveStateMutation]);
  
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

  // Fetch deal people details for all deals
  const { data: dealPeopleMap = new Map() } = useQuery({
    queryKey: ["/api/deals/people-map"],
    queryFn: async () => {
      const dealsResponse = await fetch('/api/deals');
      const deals = await dealsResponse.json();
      const peopleMap = new Map();
      
      // Fetch people details for each deal
      for (const deal of deals) {
        try {
          const peopleResponse = await fetch(`/api/deals/${deal.id}/people-with-details`);
          const people = await peopleResponse.json();
          peopleMap.set(deal.id, people);
        } catch (error) {
          console.error(`Failed to fetch people for deal ${deal.id}:`, error);
          peopleMap.set(deal.id, []);
        }
      }
      
      return peopleMap;
    },
    enabled: deals.length > 0,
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
      const dealPeople = dealPeopleMap.get(deal.id) || [];
      const primaryPerson = dealPeople.find(dp => dp.isPrimary)?.person || dealPeople[0]?.person;
      const allContactNames = dealPeople.map(dp => dp.person.contactName).join(', ');
      
      return {
        id: deal.id,
        title: deal.title,
        product: deal.product,
        value: deal.amount ? formatCurrency(deal.amount) : '$0',
        type: deal.type || '',
        stage: deal.stage,
        assignedTo: assignedSalesperson ? assignedSalesperson.name : 'Unassigned',
        created: formatDate(deal.createdAt),
        updated: formatDate(deal.updatedAt),
        // People fields
        primaryContact: primaryPerson?.contactName || '',
        primaryCompany: primaryPerson?.company || '',
        primaryEmail: primaryPerson?.email || '',
        primaryPhone: primaryPerson?.phone || '',
        allContacts: allContactNames || '',
      };
    });
  }, [deals, salespersons, dealPeopleMap]);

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
              if (colKey === 'title') {
                return `<a href="/deals/${row.id}" class="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer">${data}</a>`;
              }
              if (colKey === 'primaryContact' && row.primaryContact) {
                return `<a href="/people/${row.primaryPersonId || ''}" class="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer">${data}</a>`;
              }
              return data || '';
            }
          };
        }),
        pageLength: 25,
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
                // Update our filters state and save with a small delay
                setTimeout(() => {
                  const filters = getCurrentFilters();
                  setColumnFilters(filters);
                  saveCurrentState();
                }, 300);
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
  }, [tableData, visibleColumns]);
  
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

        // Special renderer for title column to make it clickable
        if (col.key === 'title') {
          return {
            ...baseConfig,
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
          };
        }

        // Special renderer for primary contact to make it clickable
        if (col.key === 'primaryContact') {
          return {
            ...baseConfig,
            renderer: function(instance: any, td: any, row: any, col: any, prop: any, value: any, cellProperties: any) {
              if (value) {
                const dealId = instance.getDataAtRowProp(row, 'id');
                const dealPeople = dealPeopleMap.get(dealId) || [];
                const primaryPerson = dealPeople.find(dp => dp.isPrimary)?.person || dealPeople[0]?.person;
                
                if (primaryPerson) {
                  td.innerHTML = `<a href="/people/${primaryPerson.id}" class="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer" data-person-id="${primaryPerson.id}">${value}</a>`;
                  
                  const link = td.querySelector('a');
                  if (link) {
                    link.addEventListener('click', (e) => {
                      e.preventDefault();
                      window.history.pushState({}, '', `/people/${primaryPerson.id}`);
                      window.dispatchEvent(new PopStateEvent('popstate'));
                    });
                  }
                } else {
                  td.innerHTML = value;
                }
              } else {
                td.innerHTML = '';
              }
              
              return td;
            }
          };
        }

        return baseConfig;
      });
  }, [visibleColumns, dealPeopleMap]);
  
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
    afterFilter: (conditionsByColumn: any) => {
      // Update column filters state when filters change
      try {
        console.log('Filter changed, updating state. Conditions:', conditionsByColumn);
        
        // Try to capture filters from the callback parameter
        const filters: Record<string, any> = {};
        if (conditionsByColumn && Array.isArray(conditionsByColumn)) {
          conditionsByColumn.forEach((conditions: any, columnIndex: number) => {
            if (conditions && conditions.length > 0 && columnIndex < visibleColumns.length) {
              const column = visibleColumns[columnIndex];
              filters[column] = conditions.map((condition: any) => ({
                type: condition.name || condition.type,
                args: condition.args || []
              }));
            }
          });
        }

        // If we got filters from callback, use those; otherwise fall back to getCurrentFilters
        const finalFilters = Object.keys(filters).length > 0 ? filters : getCurrentFilters();
        console.log('Final filters to save:', finalFilters);
        setColumnFilters(finalFilters);
      } catch (error) {
        console.warn('Error updating filter state:', error);
      }
    },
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
  }), [tableData, columns, handleAfterChange, getCurrentFilters]);
  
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
        <div className="flex gap-2">
          <SavedViewsManager 
            tableType="deals"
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
              
              <div className="px-2 py-1.5 text-xs font-medium text-gray-500 uppercase tracking-wide">
                Deal Fields
              </div>
              {dealColumns.map((column) => (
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
              
              <DropdownMenuSeparator />
              <div className="px-2 py-1.5 text-xs font-medium text-gray-500 uppercase tracking-wide">
                People Fields
              </div>
              {peopleColumns.map((column) => (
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
          <Link to="/deals/new">
            <Button className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white">
              <PlusIcon className="mr-2 h-4 w-4" />
              Add Deal
            </Button>
          </Link>
        </div>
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