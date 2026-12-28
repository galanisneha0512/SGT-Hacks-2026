import Badge from "../common/Badge.jsx";
export default function BookingCard({ booking = {} }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-white p-4">
      <div>
        <h3 className="font-semibold">
          {booking.facilityName || "Court booking"}
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          {booking.date || "Date TBD"} · {booking.slot || "Time slot TBD"}
        </p>
      </div>
      <Badge tone={booking.status === "Confirmed" ? "green" : "amber"}>
        {booking.status || "Pending"}
      </Badge>
    </div>
  );
}
