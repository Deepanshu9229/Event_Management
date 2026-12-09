import { requireOrg } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default async function DashboardPage() {
  const org = await requireOrg();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Welcome, {org.name}</h1>
        <p className="text-sm text-muted-foreground">{org.email} · {org.phone}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your events</CardTitle>
          <CardDescription>
            {org.description || 'Manage your events and track participant registrations here.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No events yet.</p>
        </CardContent>
      </Card>
    </div>
  );
}
