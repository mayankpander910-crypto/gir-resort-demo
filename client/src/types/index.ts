export interface RoomAmenity { amenity: { id: string; name: string; category?: string } }
export interface RoomImage { id: string; url: string; alt?: string; sortOrder: number }
export interface Room { id: string; name: string; status: string; images: RoomImage[] }
export interface RoomCategory {
  id: string; name: string; slug: string; description: string;
  basePricePaise: number; maxOccupancy: number; sizeSqft: number; bedConfig: string;
  amenities: RoomAmenity[]; rooms: Room[];
}
export interface Guest { id: string; fullName: string; email: string; phone: string }
export interface Payment {
  id: string; type: 'ADVANCE' | 'FULL' | 'BALANCE' | 'REFUND';
  amountPaise: number; status: string; razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null; createdAt: string;
}
export interface BookingRoom { id: string; nights: number; pricePaise: number; room?: Room & { category?: RoomCategory } }
export interface Booking {
  id: string; reference: string; checkIn: string; checkOut: string;
  adults: number; children: number; roomsCount: number; status: string;
  totalPaise: number; taxPaise: number; advancePaise: number; paidPaise: number;
  specialRequests?: string | null; guest: Guest; rooms: BookingRoom[]; payments: Payment[];
  createdAt: string;
}
export interface Enquiry {
  id: string; reference: string; type: string; name: string; email: string;
  phone?: string | null; subject?: string | null; message: string;
  status: string; internalNotes?: string | null; createdAt: string;
}
export interface Testimonial { id: string; guestName: string; location?: string | null; rating: number; text: string }
export interface GalleryImage { id: string; url: string; alt?: string | null; sortOrder: number; category?: { name: string; slug: string } }
export interface AvailabilityResult { category: RoomCategory; availableRooms: number; available: boolean }
export interface DashboardStats {
  totalBookings: number; todaysCheckIns: number; todaysCheckOuts: number;
  totalRooms: number; occupiedRooms: number; availableRooms: number;
  totalRevenuePaise: number; pendingPaymentsPaise: number; newEnquiries: number;
}
export interface User { id: string; name: string; email: string; roles: string[] }
