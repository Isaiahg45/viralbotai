 import { useEffect, useState } from "react";
 import { supabase } from "@/integrations/supabase/client";
 import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
 import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
 import { Badge } from "@/components/ui/badge";
 import { Loader2, Users } from "lucide-react";
 import { format } from "date-fns";
 
 interface ReferralSource {
   id: string;
   user_id: string;
   sources: string[];
   created_at: string;
   email: string | null;
 }
 
 export const AdminReferralSources = () => {
   const [data, setData] = useState<ReferralSource[]>([]);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState<string | null>(null);
 
   useEffect(() => {
     const fetchData = async () => {
       try {
         const { data: result, error: err } = await supabase.rpc('get_referral_sources_with_emails');
         
         if (err) throw err;
         setData(result || []);
       } catch (err: any) {
         console.error('Error fetching referral sources:', err);
         setError(err.message || 'Failed to load referral sources');
       } finally {
         setLoading(false);
       }
     };
 
     fetchData();
   }, []);
 
   if (loading) {
     return (
       <Card className="bg-card border-border">
         <CardContent className="flex items-center justify-center py-8">
           <Loader2 className="w-6 h-6 animate-spin text-primary" />
         </CardContent>
       </Card>
     );
   }
 
  // Silently hide if there's an error (user is not admin)
  if (error) {
    return null;
  }
 
   return (
     <Card className="bg-card border-border">
       <CardHeader>
         <CardTitle className="flex items-center gap-2">
           <Users className="w-5 h-5 text-primary" />
           How Did You Hear About Us?
           <Badge variant="secondary" className="ml-2">{data.length} responses</Badge>
         </CardTitle>
       </CardHeader>
       <CardContent>
         {data.length === 0 ? (
           <p className="text-muted-foreground text-center py-4">No responses yet.</p>
         ) : (
           <div className="overflow-x-auto">
             <Table>
               <TableHeader>
                 <TableRow>
                   <TableHead>Email</TableHead>
                   <TableHead>Sources</TableHead>
                   <TableHead>Date</TableHead>
                 </TableRow>
               </TableHeader>
               <TableBody>
                 {data.map((item) => (
                   <TableRow key={item.id}>
                     <TableCell className="font-medium">
                       {item.email || <span className="text-muted-foreground italic">Unknown</span>}
                     </TableCell>
                     <TableCell>
                       <div className="flex flex-wrap gap-1">
                         {item.sources.map((source, idx) => (
                           <Badge key={idx} variant="outline" className="text-xs">
                             {source}
                           </Badge>
                         ))}
                       </div>
                     </TableCell>
                     <TableCell className="text-muted-foreground text-sm">
                       {format(new Date(item.created_at), 'MMM dd, yyyy')}
                     </TableCell>
                   </TableRow>
                 ))}
               </TableBody>
             </Table>
           </div>
         )}
       </CardContent>
     </Card>
   );
 };