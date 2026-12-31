import { supabase } from "@/integrations/supabase/client";

export async function addCreditsToUser(email: string, amount: number, description?: string) {
  const { data, error } = await supabase.functions.invoke('add-credits-admin', {
    body: {
      email,
      amount,
      description: description || 'Admin added credits'
    }
  });

  if (error) {
    throw new Error(`Failed to add credits: ${error.message}`);
  }

  return data;
}
