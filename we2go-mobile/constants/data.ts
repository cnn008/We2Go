import { Destination } from '../types';

export const POPULAR_DESTINATIONS: Destination[] = [
    {
        id: 1,
        name: "Vịnh Hạ Long",
        location: "Quảng Ninh, Việt Nam",
        rating: 4.8,
        reviews: 1205,
        pricePerNight: 1500000,
        imageUrl: "https://picsum.photos/id/1015/600/400",
        tags: ["Biển", "Du thuyền", "Di sản"]
    },
    {
        id: 2,
        name: "Thành phố Đà Nẵng",
        location: "Đà Nẵng, Việt Nam",
        rating: 4.9,
        reviews: 3400,
        pricePerNight: 1200000,
        imageUrl: "https://picsum.photos/id/1047/600/400",
        tags: ["Cầu Rồng", "Biển Mỹ Khê", "Sôi động"]
    },
    {
        id: 3,
        name: "Sapa - Thị trấn sương mù",
        location: "Lào Cai, Việt Nam",
        rating: 4.7,
        reviews: 2100,
        pricePerNight: 900000,
        imageUrl: "https://picsum.photos/id/28/600/400",
        tags: ["Núi rừng", "Ruộng bậc thang", "Trekking"]
    },
    {
        id: 4,
        name: "Phố cổ Hội An",
        location: "Quảng Nam, Việt Nam",
        rating: 4.9,
        reviews: 4500,
        pricePerNight: 1100000,
        imageUrl: "https://picsum.photos/id/234/600/400",
        tags: ["Cổ kính", "Đèn lồng", "Ẩm thực"]
    },
];

export const REVIEWS = [
    {
        id: 1,
        user: "Nguyễn Văn A",
        avatar: "https://picsum.photos/id/64/100/100",
        text: "AI của We2Go đã giúp tôi tiết kiệm hàng giờ tìm kiếm. Lịch trình đi Đà Lạt rất chi tiết!",
        rating: 5
    },
    {
        id: 2,
        user: "Sarah Jenkins",
        avatar: "https://picsum.photos/id/65/100/100",
        text: "Amazing experience. The hotel recommendations were spot on regarding my budget.",
        rating: 5
    }
];
