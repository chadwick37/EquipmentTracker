import { useState, useRef, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PlusIcon } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { HotTable } from '@handsontable/react';
import { registerAllModules } from 'handsontable/registry';
import 'handsontable/dist/handsontable.full.min.css';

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

export default function PeopleTable() {
  const hotTableRef = useRef(null);
  
  const { data: people = [], isLoading } = useQuery<PersonData[]>({
    queryKey: ["/api/people"],
  });
  
  const { data: salespersons = [] } = useQuery<Array<{id: number, name: string}>>({
    queryKey: ["/api/salespersons"],
  });
  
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
  
  const columns = useMemo(() => [
    { data: 'company', title: 'Company', type: 'text', width: 200 },
    { 
      data: 'contactName', 
      title: 'Contact',
      type: 'text',
      width: 180,
      renderer: function(instance: any, td: any, row: any, col: any, prop: any, value: any, cellProperties: any) {
        const personId = instance.getDataAtRowProp(row, 'id');
        td.innerHTML = `<a href="/people/${personId}" class="text-blue-600 hover:text-blue-800 hover:underline">${value}</a>`;
        return td;
      }
    },
    { data: 'email', title: 'Email', type: 'text', width: 200 },
    { data: 'phone', title: 'Phone', type: 'text', width: 150 },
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
    { data: 'created', title: 'Created', type: 'text', width: 120 }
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
    dropdownMenu: {
      items: {
        'filter_by_condition': {
          name: 'Filter by condition',
          key: 'filter_by_condition'
        },
        'filter_by_value': {
          name: 'Filter by value',
          key: 'filter_by_value'
        },
        'filter_action_bar': {
          name: 'Filter actions',
          key: 'filter_action_bar'
        }
      },
      callback: function(key: string, selection: any, clickEvent: any) {
        // Safely handle menu selections
        if (key && typeof key === 'string') {
          // Let Handsontable handle the standard filter operations
          return true;
        }
        return false;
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
    contextMenu: true,
    manualRowResize: true,
    manualColumnResize: true,
    search: true,
    className: 'htCenter htMiddle horizon-light-theme',
    beforeRenderer: function(td: any, row: any, col: any, prop: any, value: any, cellProperties: any) {
      // Apply alternating row colors for better readability
      if (row % 2 === 0) {
        td.style.backgroundColor = '#f8fafc';
      } else {
        td.style.backgroundColor = '#ffffff';
      }
    }
  }), [tableData, columns]);
  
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
                data={tableData}
                colHeaders={true}
                filters={true}
                dropdownMenu={true}
                columnSorting={true}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}