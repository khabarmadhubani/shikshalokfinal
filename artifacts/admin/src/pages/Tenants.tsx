import { Building2, Users, TrendingUp, CheckCircle, Plus } from "lucide-react";

export default function Tenants() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Tenant Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage institutes, domains, branding and subscriptions</p>
        </div>
        <button
          disabled
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium opacity-50 cursor-not-allowed"
          title="Multi-tenancy not yet enabled"
        >
          <Plus className="w-4 h-4" /> Add Institute
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Institutes", value: "0", icon: Building2, color: "bg-primary/10 text-primary" },
          { label: "Active Tenants", value: "0", icon: CheckCircle, color: "bg-green-500/10 text-green-400" },
          { label: "Total Students", value: "0", icon: Users, color: "bg-blue-500/10 text-blue-400" },
          { label: "Total Revenue", value: "₹0", icon: TrendingUp, color: "bg-orange-500/10 text-orange-400" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-card border border-card-border rounded-xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-sm font-medium">{label}</span>
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{value}</p>
          </div>
        ))}
      </div>

      <div className="bg-card border border-card-border rounded-xl flex flex-col items-center justify-center py-24 text-center">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
          <Building2 className="w-8 h-8 text-primary/40" />
        </div>
        <h2 className="text-base font-semibold text-foreground mb-1">No institutes added yet</h2>
        <p className="text-sm text-muted-foreground max-w-sm">
          Multi-tenant support allows you to onboard partner institutes with their own branding, domain, and student base. This feature is not yet configured.
        </p>
      </div>
    </div>
  );
}
