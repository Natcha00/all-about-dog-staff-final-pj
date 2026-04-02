// src/lib/StatusBookings/customer.types.ts
export type CustomerProfile = {
    id: string;
    name: string;
    phone?: string;
    email?: string;
    note?: string;
    address?: string;
    profilePictureUrl?: string;
  };
  

  export type CustomerDog = {
    id: string;            // dogId
    name: string;
    breed?: string;
    size?: "small" | "large";
    imageUrl?: string;
  };