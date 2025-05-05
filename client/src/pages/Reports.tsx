import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from "react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

// Sample data for charts
const salesData = [
  { name: 'Jan', value: 42000 },
  { name: 'Feb', value: 55000 },
  { name: 'Mar', value: 47000 },
  { name: 'Apr', value: 68000 },
  { name: 'May', value: 72000 },
  { name: 'Jun', value: 63000 },
  { name: 'Jul', value: 89000 },
  { name: 'Aug', value: 95000 },
  { name: 'Sep', value: 125000 },
  { name: 'Oct', value: 79000 },
  { name: 'Nov', value: 0 },
  { name: 'Dec', value: 0 },
];

const leadConversionData = [
  { name: 'New', total: 45 },
  { name: 'Contacted', total: 38 },
  { name: 'Qualified', total: 32 },
  { name: 'Demo', total: 28 },
  { name: 'Proposal', total: 22 },
  { name: 'Negotiation', total: 16 },
  { name: 'Won', total: 12 },
];

const salesByTypeData = [
  { name: 'Agriculture', tractors: 25, harvesters: 18, other: 12 },
  { name: 'Construction', excavators: 22, bulldozers: 15, loaders: 12 },
];

export default function Reports() {
  const [period, setPeriod] = useState("thisYear");
  
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-[#1E293B]">Reports</h1>
        <div className="flex gap-3">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Time period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="thisMonth">This Month</SelectItem>
              <SelectItem value="lastMonth">Last Month</SelectItem>
              <SelectItem value="thisQuarter">This Quarter</SelectItem>
              <SelectItem value="thisYear">This Year</SelectItem>
            </SelectContent>
          </Select>
          
          <Button>Export</Button>
        </div>
      </div>
      
      <Tabs defaultValue="sales" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="sales">Sales</TabsTrigger>
          <TabsTrigger value="leads">Leads</TabsTrigger>
          <TabsTrigger value="products">Products</TabsTrigger>
          <TabsTrigger value="salesperson">Salesperson</TabsTrigger>
        </TabsList>
        
        <TabsContent value="sales">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="p-6 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-[#1E293B]">Sales Overview</h2>
              </CardHeader>
              <CardContent className="p-6 h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={salesData}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value) => [`$${value.toLocaleString()}`, 'Sales']}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="value" stroke="#2563EB" activeDot={{ r: 8 }} name="Sales ($)" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="p-6 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-[#1E293B]">Lead to Deal Conversion</h2>
              </CardHeader>
              <CardContent className="p-6 h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={leadConversionData}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="total" fill="#16A34A" name="Count" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
          
          <div className="mt-6">
            <Card>
              <CardHeader className="p-6 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-[#1E293B]">Sales by Product Category</h2>
              </CardHeader>
              <CardContent className="p-6 h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={salesByTypeData}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="tractors" stackId="a" fill="#2563EB" />
                    <Bar dataKey="harvesters" stackId="a" fill="#16A34A" />
                    <Bar dataKey="other" stackId="a" fill="#F59E0B" />
                    <Bar dataKey="excavators" stackId="a" fill="#8B5CF6" />
                    <Bar dataKey="bulldozers" stackId="a" fill="#EC4899" />
                    <Bar dataKey="loaders" stackId="a" fill="#06B6D4" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="leads">
          <Card>
            <CardHeader className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-[#1E293B]">Lead Source Analysis</h2>
            </CardHeader>
            <CardContent className="p-6 h-[400px] flex items-center justify-center">
              <p className="text-gray-500">Lead reports will be implemented here</p>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="products">
          <Card>
            <CardHeader className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-[#1E293B]">Product Performance</h2>
            </CardHeader>
            <CardContent className="p-6 h-[400px] flex items-center justify-center">
              <p className="text-gray-500">Product reports will be implemented here</p>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="salesperson">
          <Card>
            <CardHeader className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-[#1E293B]">Salesperson Performance</h2>
            </CardHeader>
            <CardContent className="p-6 h-[400px] flex items-center justify-center">
              <p className="text-gray-500">Salesperson reports will be implemented here</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
