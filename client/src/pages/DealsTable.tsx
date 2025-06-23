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
  const visibleColumnsChanged = useRef<boolean>(false);
  const queryClient = useQueryClient();
  const [visibleColumns, setVisibleColumns] = useState<string[]>(defaultVisibleColumns);
  const [columnFilters, setColumnFilters] = useState<Record<string, any>>({});

  const handleLoadView = (view: SavedTableView) => {
    console.log('Loading view:', view.name, 'with filters:', view.filters);
    
    // Set flag to prevent state loading during view application
    (window as any).isLoadingView = true;
    visibleColumnsChanged.current = true;
    
    setVisibleColumns(view.visibleColumns);
    
    // Apply filters to DataTable after recreation
    setTimeout(() => {
      if (dataTableRef.current && view.filters && Object.keys(view.filters).length > 0) {
        console.log('Applying filters to DataTable:', view.filters);
        
        // Clear existing filters
        dataTableRef.current.search('').columns().search('').draw();
        
        // Apply new filters
        Object.entries(view.filters).forEach(([column, filterValue]: [string, any]) => {
          const columnIndex = view.visibleColumns.indexOf(column);
          if (columnIndex !== -1 && filterValue) {
            console.log(`Applying filter for column ${column} (${columnIndex}):`, filterValue);
            dataTableRef.current.column(columnIndex).search(filterValue).draw(false);
          }
        });
        
        setColumnFilters(view.filters);
        console.log('Filters applied successfully');
      } else if (dataTableRef.current) {
        // Clear filters if no filters in the saved view
        dataTableRef.current.search('').columns().search('').draw();
        setColumnFilters({});
      }
      
      // After applying the view, save it as the current table state for persistence
      setTimeout(() => {
        if (dataTableRef.current) {
          console.log('Saving loaded view as current table state');
          const currentState = dataTableRef.current.state();
          if (currentState) {
            fetch('/api/table-state/deals', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              credentials: 'include',
              body: JSON.stringify(currentState)
            })
            .then(() => {
              console.log('Saved view state persisted successfully');
            })
            .catch(error => {
              console.error('Error persisting saved view state:', error);
            });
          }
        }
        
        // Clear the flag after everything is complete
        (window as any).isLoadingView = false;
      }, 100);
    }, 200);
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
    if (tableRef.current && tableData.length > 0) {
      // Destroy existing DataTable if it exists
      if (dataTableRef.current) {
        try {
          dataTableRef.current.destroy();
        } catch (error) {
          console.warn('Error destroying DataTable:', error);
        }
        dataTableRef.current = null;
      }

      // Initialize new DataTable with server-side state persistence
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
        stateSave: true,
        stateDuration: -1, // Persist indefinitely
        stateLoadCallback: function(settings, callback) {
          // Load state from server unless applying a saved view
          if ((window as any).isLoadingView) {
            callback(null);
            return;
          }
          
          fetch('/api/table-state/deals', {
            method: 'GET',
            credentials: 'include'
          })
          .then(response => {
            if (response.ok) {
              return response.json();
            }
            return null;
          })
          .then(data => {
            console.log('Loading saved table state:', data);
            callback(data);
          })
          .catch(error => {
            console.log('No saved state found, using defaults');
            callback(null);
          });
        },
        stateSaveCallback: function(settings, data) {
          // Save state to server
          if (!(window as any).isLoadingView) {
            console.log('Saving table state:', data);
            fetch('/api/table-state/deals', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              credentials: 'include',
              body: JSON.stringify(data)
            })
            .catch(error => {
              console.error('Error saving table state:', error);
            });
          }
        },
        stateLoadParams: function(settings, data) {
          // Only load state if no saved view is being applied
          return !(window as any).isLoadingView;
        },
        initComplete: function() {
          // Add advanced column filters
          this.api().columns().every(function(index) {
            const column = this;
            const title = column.header().textContent;
            const columnKey = visibleColumns[index];
            
            // Create filter container
            const filterContainer = document.createElement('div');
            filterContainer.className = 'mt-2';
            
            // Check if this is a date column
            if (columnKey === 'created' || columnKey === 'updated') {
              // Create date range filter
              const dateContainer = document.createElement('div');
              dateContainer.className = 'flex gap-1';
              
              const fromDate = document.createElement('input');
              fromDate.type = 'date';
              fromDate.placeholder = 'From';
              fromDate.className = 'w-1/2 px-1 py-1 text-xs border border-gray-300 rounded';
              
              const toDate = document.createElement('input');
              toDate.type = 'date';
              toDate.placeholder = 'To';
              toDate.className = 'w-1/2 px-1 py-1 text-xs border border-gray-300 rounded';
              
              // Custom date range filtering
              const applyDateFilter = () => {
                const fromVal = fromDate.value;
                const toVal = toDate.value;
                
                if (fromVal || toVal) {
                  // Remove any existing date filters first
                  $.fn.dataTable.ext.search = $.fn.dataTable.ext.search.filter(function(fn) {
                    return fn.toString().indexOf('dateRangeFilter') === -1;
                  });
                  
                  // Custom search function for date range
                  $.fn.dataTable.ext.search.push(function dateRangeFilter(settings, data, dataIndex) {
                    if (settings.nTable !== column.table().node()) return true;
                    
                    const dateStr = data[index];
                    if (!dateStr) return true;
                    
                    // Parse the date from the formatted string
                    const rowDate = new Date(dateStr);
                    const from = fromVal ? new Date(fromVal) : null;
                    const to = toVal ? new Date(toVal + 'T23:59:59') : null;
                    
                    if (from && rowDate < from) return false;
                    if (to && rowDate > to) return false;
                    
                    return true;
                  });
                } else {
                  // Remove custom search function
                  $.fn.dataTable.ext.search = $.fn.dataTable.ext.search.filter(function(fn) {
                    return fn.toString().indexOf('dateRangeFilter') === -1;
                  });
                }
                
                if (column.table && column.table()) {
                  column.table().draw();
                  setColumnFilters(getCurrentFilters());
                }
              };
              
              $(fromDate).on('change', applyDateFilter);
              $(toDate).on('change', applyDateFilter);
              
              dateContainer.appendChild(fromDate);
              dateContainer.appendChild(toDate);
              filterContainer.appendChild(dateContainer);
            } else if (columnKey === 'assignedTo' || columnKey === 'stage' || columnKey === 'type') {
              // Create dropdown filter for categorical columns
              const select = document.createElement('select');
              select.className = 'w-full px-2 py-1 text-sm border border-gray-300 rounded';
              
              // Get unique values for this column
              const uniqueValues = [...new Set(
                column.data().toArray().filter(val => val && val.trim() !== '')
              )].sort();
              
              // Add default option
              const defaultOption = document.createElement('option');
              defaultOption.value = '';
              defaultOption.textContent = `All ${title}`;
              select.appendChild(defaultOption);
              
              // Add unique values as options
              uniqueValues.forEach(value => {
                const option = document.createElement('option');
                option.value = value;
                option.textContent = value;
                select.appendChild(option);
              });
              
              $(select).on('change', function() {
                const val = (this as HTMLSelectElement).value;
                column.search(val ? `^${val}$` : '', true, false).draw();
                setColumnFilters(getCurrentFilters());
              });
              
              filterContainer.appendChild(select);
            } else {
              // Create text input with search suggestions
              const inputContainer = document.createElement('div');
              inputContainer.className = 'relative';
              
              const input = document.createElement('input');
              input.placeholder = `Filter ${title}`;
              input.className = 'w-full px-2 py-1 text-sm border border-gray-300 rounded';
              
              const suggestionsList = document.createElement('div');
              suggestionsList.className = 'absolute top-full left-0 right-0 bg-white border border-gray-300 rounded-b max-h-40 overflow-y-auto z-50 hidden';
              
              // Get unique values for suggestions
              const uniqueValues = [...new Set(
                column.data().toArray()
                  .filter(val => val && val.trim() !== '')
                  .map(val => typeof val === 'string' ? val.toLowerCase() : String(val).toLowerCase())
              )].sort();
              
              // Show suggestions on focus
              $(input).on('input focus', function() {
                const searchTerm = (this as HTMLInputElement).value.toLowerCase();
                suggestionsList.innerHTML = '';
                
                if (searchTerm.length > 0) {
                  const matches = uniqueValues.filter(val => 
                    val.includes(searchTerm)
                  ).slice(0, 10);
                  
                  if (matches.length > 0) {
                    matches.forEach(match => {
                      const item = document.createElement('div');
                      item.className = 'px-2 py-1 cursor-pointer hover:bg-gray-100 text-sm';
                      item.textContent = match;
                      item.onclick = () => {
                        input.value = match;
                        column.search(match).draw();
                        suggestionsList.classList.add('hidden');
                        setColumnFilters(getCurrentFilters());
                      };
                      suggestionsList.appendChild(item);
                    });
                    suggestionsList.classList.remove('hidden');
                  } else {
                    suggestionsList.classList.add('hidden');
                  }
                } else {
                  suggestionsList.classList.add('hidden');
                }
              });
              
              // Hide suggestions when clicking outside
              $(document).on('click', function(e) {
                if (!inputContainer.contains(e.target as Node)) {
                  suggestionsList.classList.add('hidden');
                }
              });
              
              $(input).on('keyup change', function() {
                if (column.search() !== (this as HTMLInputElement).value) {
                  column.search((this as HTMLInputElement).value).draw();
                  setColumnFilters(getCurrentFilters());
                }
              });
              
              inputContainer.appendChild(input);
              inputContainer.appendChild(suggestionsList);
              filterContainer.appendChild(inputContainer);
            }
            
            $(column.header()).append(filterContainer);
          });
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
        try {
          dataTableRef.current.destroy();
        } catch (error) {
          console.warn('Error destroying DataTable:', error);
        }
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