import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { supabase } from '../lib/supabaseClient';
import { socialService, ForumPost, ForumComment } from '../services/socialService';
import { 
    MessageSquare, Heart, Share2, MoreHorizontal, Image as ImageIcon, 
    Send, UserPlus, X, Check, PlusCircle, Bold, Italic, Link as LinkIcon, 
    List, Type, Hotel, Utensils, Plane, BookOpen, Users, Compass, 
    MessageCircle as MessageCircleIcon, Search, Filter, TrendingUp, Trash2
} from 'lucide-react';
import ChatWindow from './ChatWindow';

interface ForumPageProps {
    onBack: () => void;
}

const CATEGORIES = [
    { id: 'all', name: 'Tất cả', icon: List, color: 'bg-gray-100 text-gray-600' },
    { id: 'khach-san', name: 'Khách sạn', icon: Hotel, color: 'bg-blue-100 text-blue-600' },
    { id: 'am-thuc', name: 'Chia sẻ ẩm thực', icon: Utensils, color: 'bg-orange-100 text-orange-600' },
    { id: 've-may-bay', name: 'Săn vé máy bay', icon: Plane, color: 'bg-sky-100 text-sky-600' },
    { id: 'kinh-nghiem', name: 'Kinh nghiệm du lịch', icon: BookOpen, color: 'bg-green-100 text-green-600' },
    { id: 'ket-ban', name: 'Kết bạn bốn phương', icon: Users, color: 'bg-pink-100 text-pink-600' },
    { id: 'kham-pha', name: 'Khám phá', icon: Compass, color: 'bg-purple-100 text-purple-600' },
    { id: 'trai-nghiem', name: 'Chia sẻ trải nghiệm', icon: MessageCircleIcon, color: 'bg-teal-100 text-teal-600' },
];

const ForumPage: React.FC<ForumPageProps> = ({ onBack }) => {
    const [posts, setPosts] = useState<ForumPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [createModalOpen, setCreateModalOpen] = useState(false);
    
    // Create Post State
    const [newPostTitle, setNewPostTitle] = useState("");
    const [newPostContent, setNewPostContent] = useState("");
    const [newPostTags, setNewPostTags] = useState("");
    const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[1].id); // Default to first real category
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    
    const [user, setUser] = useState<any>(null);
    const [activeCategory, setActiveCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    // Comments State
    const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
    const [comments, setComments] = useState<{ [postId: string]: ForumComment[] }>({});
    const [commentInput, setCommentInput] = useState("");
    const [loadingComments, setLoadingComments] = useState(false);

    // Chat & Friend States
    const [activeChatFriend, setActiveChatFriend] = useState<{ id: string, name: string, avatar: string } | null>(null);

    useEffect(() => {
        loadPosts();
        checkUser();
    }, []);

    const checkUser = async () => {
        const { data } = await supabase.auth.getUser();
        setUser(data.user);
    };

    const loadPosts = async () => {
        try {
            setLoading(true);
            const data = await socialService.getPosts();
            setPosts(data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleCreatePost = async () => {
        if (!newPostContent.trim() && !selectedFile) return;
        try {
            // Combine selected category with manual tags
            const categoryName = CATEGORIES.find(c => c.id === selectedCategory)?.name || '';
            const tagsList = [categoryName, ...newPostTags.split(',').map(t => t.trim()).filter(t => t)];
            
            await socialService.createPost(newPostContent, selectedFile || undefined, newPostTitle, tagsList);
            setCreateModalOpen(false);
            setNewPostContent("");
            setNewPostTitle("");
            setNewPostTags("");
            setSelectedFile(null);
            loadPosts();
        } catch (e) {
            console.error(e);
            alert("Lỗi khi đăng bài");
        }
    };

    const handleDeletePost = async (postId: string) => {
        if (!confirm("Bạn có chắc chắn muốn xóa bài viết này không?")) return;
        try {
            await socialService.deletePost(postId);
            setPosts(prev => prev.filter(p => p.id !== postId));
            alert("Đã xóa bài viết thành công!");
        } catch (e) {
            console.error(e);
            alert("Lỗi khi xóa bài viết");
        }
    };

    const handleLike = async (post: ForumPost) => {
        if (!user) {
            alert("Vui lòng đăng nhập để thích bài viết");
            return;
        }

        // Optimistic update
        const isLiked = post.is_liked_by_me;
        setPosts(prev => prev.map(p => {
            if (p.id === post.id) {
                return {
                    ...p,
                    is_liked_by_me: !isLiked,
                    likes_count: isLiked ? p.likes_count - 1 : p.likes_count + 1
                };
            }
            return p;
        }));

        try {
            await socialService.toggleLike(post.id, isLiked || false);
        } catch (e) {
            console.error(e);
            loadPosts(); // Revert on error
        }
    };

    const toggleComments = async (postId: string) => {
        if (expandedPostId === postId) {
            setExpandedPostId(null);
            return;
        }

        setExpandedPostId(postId);
        if (!comments[postId]) {
            setLoadingComments(true);
            try {
                const data = await socialService.getComments(postId);
                setComments(prev => ({ ...prev, [postId]: data }));
            } catch (e) {
                console.error(e);
            } finally {
                setLoadingComments(false);
            }
        }
    };

    const handleSendComment = async (postId: string) => {
        if (!user) {
            alert("Vui lòng đăng nhập để bình luận");
            return;
        }
        if (!commentInput.trim()) return;

        try {
            const newComment = await socialService.createComment(postId, commentInput);

            // Update comments list
            setComments(prev => ({
                ...prev,
                [postId]: [...(prev[postId] || []), newComment]
            }));

            // Update post comment count (optimistic)
            setPosts(prev => prev.map(p =>
                p.id === postId ? { ...p, comments_count: (p.comments_count || 0) + 1 } : p
            ));

            setCommentInput("");
        } catch (e) {
            console.error(e);
            alert("Lỗi khi gửi bình luận");
        }
    };

    const handleFriendAction = async (targetUserId: string, action: 'add' | 'chat') => {
        if (!user) return alert("Vui lòng đăng nhập");
        if (targetUserId === user.id) return;

        if (action === 'chat') {
            let targetUser = posts.find(p => p.user_id === targetUserId)?.user;
            
            // If not found in posts, search in comments
            if (!targetUser) {
                Object.values(comments).forEach(postComments => {
                    const comment = postComments.find(c => c.user_id === targetUserId);
                    if (comment?.user) {
                        targetUser = comment.user;
                    }
                });
            }

            if (targetUser) {
                setActiveChatFriend({
                    id: targetUserId,
                    name: targetUser.name,
                    avatar: targetUser.avatar_url
                });
            } else {
                 alert("Không thể tìm thấy thông tin người dùng.");
            }
        } else {
            try {
                await socialService.sendFriendRequest(targetUserId);
                alert("Đã gửi lời mời kết bạn!");
            } catch (e) {
                alert("Không thể gửi lời mời hoặc đã gửi trước đó.");
            }
        }
    };

    // Filter posts
    const filteredPosts = posts.filter(post => {
        const matchesCategory = activeCategory === 'all' || post.tags?.some(tag => {
            const catName = CATEGORIES.find(c => c.id === activeCategory)?.name;
            return tag.toLowerCase() === catName?.toLowerCase();
        });
        const matchesSearch = !searchQuery || 
            post.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
            post.content.toLowerCase().includes(searchQuery.toLowerCase());
        
        return matchesCategory && matchesSearch;
    });

    return (
        <div className="min-h-screen bg-gray-50 pt-20 pb-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                
                {/* Modern Header Section */}
                <div className="relative rounded-3xl overflow-hidden mb-8 bg-gradient-to-r from-indigo-600 to-purple-700 shadow-xl">
                    <div className="absolute inset-0 bg-black/20"></div>
                    <div className="relative p-8 md:p-12 text-white">
                        <h1 className="text-3xl md:text-4xl font-bold mb-4">Diễn Đàn Cộng Đồng We2Go</h1>
                        <p className="text-lg text-indigo-100 max-w-2xl mb-8">
                            Nơi chia sẻ đam mê du lịch, kết nối bạn bè và khám phá những chân trời mới.
                        </p>
                        
                        <div className="flex flex-col md:flex-row gap-4 max-w-3xl">
                            <div className="flex-1 relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                                <input 
                                    type="text" 
                                    placeholder="Tìm kiếm chủ đề, bài viết..." 
                                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-white/50 shadow-lg"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <button
                                onClick={() => setCreateModalOpen(true)}
                                className="bg-white text-indigo-600 px-6 py-3 rounded-xl font-bold hover:bg-indigo-50 transition-colors shadow-lg flex items-center justify-center gap-2"
                            >
                                <PlusCircle size={20} /> Tạo chủ đề mới
                            </button>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                    {/* Left Sidebar - Categories */}
                    <div className="lg:col-span-1 space-y-6">
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden sticky top-24">
                            <div className="p-4 border-b border-gray-100 bg-gray-50">
                                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                                    <Filter size={18} /> Chuyên mục
                                </h3>
                            </div>
                            <div className="p-2">
                                {CATEGORIES.map(cat => (
                                    <button
                                        key={cat.id}
                                        onClick={() => setActiveCategory(cat.id)}
                                        className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all mb-1 ${
                                            activeCategory === cat.id 
                                            ? 'bg-indigo-50 text-indigo-700 font-bold shadow-sm' 
                                            : 'hover:bg-gray-50 text-gray-600'
                                        }`}
                                    >
                                        <div className={`p-2 rounded-lg ${activeCategory === cat.id ? 'bg-indigo-100' : cat.color}`}>
                                            <cat.icon size={18} />
                                        </div>
                                        <span className="flex-1 text-left">{cat.name}</span>
                                        {activeCategory === cat.id && <Check size={16} />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Mini Stats or Info */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <TrendingUp size={18} className="text-green-500" /> Thống kê
                            </h3>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Thành viên</span>
                                    <span className="font-bold text-gray-900">12.5k</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Bài viết</span>
                                    <span className="font-bold text-gray-900">{posts.length}+</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Đang trực tuyến</span>
                                    <span className="font-bold text-green-600">142</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Main Feed */}
                    <div className="lg:col-span-3 space-y-6">
                        {/* Feed Filter Tabs (Optional - could be Latest/Popular) */}
                        <div className="flex items-center gap-4 border-b border-gray-200 pb-2">
                            <button className="text-gray-900 font-bold border-b-2 border-indigo-600 pb-2 px-2">Mới nhất</button>
                            <button className="text-gray-500 hover:text-gray-700 pb-2 px-2">Nổi bật</button>
                            <button className="text-gray-500 hover:text-gray-700 pb-2 px-2">Đang theo dõi</button>
                        </div>

                        {loading ? (
                            [1, 2, 3].map(i => (
                                <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 animate-pulse">
                                    <div className="flex gap-4 mb-4">
                                        <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                                        <div className="flex-1 space-y-2">
                                            <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                                            <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                                        </div>
                                    </div>
                                    <div className="h-32 bg-gray-200 rounded-xl mb-4"></div>
                                </div>
                            ))
                        ) : filteredPosts.length > 0 ? (
                            filteredPosts.map(post => (
                                <div key={post.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 overflow-hidden group">
                                    <div className="p-6">
                                        {/* Post Header */}
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="flex gap-3 relative cursor-pointer">
                                                <img
                                                    src={post.user?.avatar_url || `https://ui-avatars.com/api/?name=${post.user?.name}&background=random`}
                                                    alt={post.user?.name}
                                                    className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm"
                                                />
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="font-bold text-gray-900 hover:text-indigo-600 transition-colors">{post.user?.name}</h4>
                                                        <span className="bg-gradient-to-r from-yellow-100 to-yellow-200 text-yellow-800 text-[10px] px-1.5 py-0.5 rounded font-bold border border-yellow-300">
                                                            LV.{post.user?.level}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                                                        <span>{new Date(post.created_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                                                    </div>
                                                </div>

                                                {/* Hover User Actions */}
                                                <div className="absolute top-12 left-0 bg-white shadow-xl rounded-xl p-2 w-48 z-10 hidden group-hover:block border border-gray-100 animate-fade-in opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <div className="flex flex-col gap-1">
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleFriendAction(post.user_id, 'add'); }}
                                                            className="flex items-center gap-3 text-sm text-gray-700 hover:text-indigo-600 hover:bg-indigo-50 p-2 rounded-lg transition-colors text-left font-medium"
                                                        >
                                                            <UserPlus size={16} /> Kết bạn
                                                        </button>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleFriendAction(post.user_id, 'chat'); }}
                                                            className="flex items-center gap-3 text-sm text-gray-700 hover:text-indigo-600 hover:bg-indigo-50 p-2 rounded-lg transition-colors text-left font-medium"
                                                        >
                                                            <MessageCircleIcon size={16} /> Nhắn tin
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {user && post.user_id === user.id && (
                                                    <button 
                                                        onClick={() => handleDeletePost(post.id)}
                                                        className="text-gray-400 hover:text-red-500 p-1 hover:bg-red-50 rounded-full transition-colors"
                                                        title="Xóa bài viết"
                                                    >
                                                        <Trash2 size={20} />
                                                    </button>
                                                )}
                                                <button className="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-100 rounded-full transition-colors"><MoreHorizontal size={20} /></button>
                                            </div>
                                        </div>

                                        {/* Content */}
                                        <div className="mb-4">
                                            {post.title && <h3 className="text-xl font-bold text-gray-900 mb-2 leading-tight">{post.title}</h3>}
                                            
                                            {/* Category/Tags Badge */}
                                            <div className="flex flex-wrap gap-2 mb-4">
                                                {post.tags && post.tags.map((tag, idx) => {
                                                    const category = CATEGORIES.find(c => c.name === tag);
                                                    return (
                                                        <span key={idx} className={`text-xs px-2.5 py-1 rounded-full font-bold border ${category ? category.color.replace('text-', 'border-').replace('bg-', 'bg-opacity-20 ') : 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                                                            #{tag}
                                                        </span>
                                                    );
                                                })}
                                            </div>

                                            <div className="text-gray-700 text-[15px] prose prose-slate max-w-none line-clamp-4 hover:line-clamp-none transition-all">
                                                <ReactMarkdown>{post.content}</ReactMarkdown>
                                            </div>

                                            {post.image_url && (
                                                <div className="mt-4 rounded-xl overflow-hidden shadow-sm border border-gray-100">
                                                    <img src={post.image_url} alt="Post content" className="w-full h-auto max-h-[500px] object-cover hover:scale-[1.02] transition-transform duration-500" />
                                                </div>
                                            )}
                                        </div>

                                        {/* Actions Footer */}
                                        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                                            <div className="flex gap-4">
                                                <button
                                                    onClick={() => handleLike(post)}
                                                    className={`flex items-center gap-2 text-sm font-medium transition-colors ${post.is_liked_by_me ? 'text-red-500' : 'text-gray-500 hover:text-red-500'}`}
                                                >
                                                    <Heart size={20} className={post.is_liked_by_me ? 'fill-current' : ''} />
                                                    {post.likes_count > 0 && <span>{post.likes_count}</span>}
                                                </button>
                                                <button
                                                    onClick={() => toggleComments(post.id)}
                                                    className={`flex items-center gap-2 text-sm font-medium transition-colors ${expandedPostId === post.id ? 'text-indigo-600' : 'text-gray-500 hover:text-indigo-600'}`}
                                                >
                                                    <MessageSquare size={20} />
                                                    {post.comments_count > 0 && <span>{post.comments_count}</span>}
                                                </button>
                                                <button className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors">
                                                    <Share2 size={20} />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Comments Section */}
                                        {expandedPostId === post.id && (
                                            <div className="mt-4 pt-4 border-t border-gray-100 animate-fade-in">
                                                <div className="space-y-4 mb-4 max-h-96 overflow-y-auto custom-scrollbar pr-2">
                                                    {loadingComments ? (
                                                        <div className="text-center py-4 text-gray-500">Đang tải bình luận...</div>
                                                    ) : comments[post.id]?.length > 0 ? (
                                                        comments[post.id].map(comment => (
                                                            <div key={comment.id} className="flex gap-3">
                                                                <img
                                                                    src={comment.user?.avatar_url || `https://ui-avatars.com/api/?name=${comment.user?.name}`}
                                                                    className="w-8 h-8 rounded-full object-cover"
                                                                    alt={comment.user?.name}
                                                                />
                                                                <div className="flex-1 bg-gray-50 rounded-2xl rounded-tl-none p-3 text-sm">
                                                                    <div className="flex justify-between items-baseline mb-1">
                                                                        <span className="font-bold text-gray-900">{comment.user?.name}</span>
                                                                        <span className="text-xs text-gray-500">{new Date(comment.created_at).toLocaleDateString('vi-VN')}</span>
                                                                    </div>
                                                                    <p className="text-gray-700">{comment.content}</p>
                                                                </div>
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <div className="text-center py-4 text-gray-400 text-sm">Chưa có bình luận nào. Hãy là người đầu tiên!</div>
                                                    )}
                                                </div>
                                                
                                                <div className="flex gap-2 items-center">
                                                    <input
                                                        type="text"
                                                        value={commentInput}
                                                        onChange={(e) => setCommentInput(e.target.value)}
                                                        placeholder="Viết bình luận..."
                                                        className="flex-1 px-4 py-2 bg-gray-100 border-0 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm"
                                                        onKeyDown={(e) => e.key === 'Enter' && handleSendComment(post.id)}
                                                    />
                                                    <button
                                                        onClick={() => handleSendComment(post.id)}
                                                        disabled={!commentInput.trim()}
                                                        className="p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                                    >
                                                        <Send size={18} />
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-20 bg-white rounded-2xl shadow-sm border border-gray-100">
                                <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <MessageSquare size={32} className="text-gray-400" />
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-2">Chưa có bài viết nào</h3>
                                <p className="text-gray-500 mb-6">Hãy là người đầu tiên chia sẻ trong chuyên mục này!</p>
                                <button
                                    onClick={() => setCreateModalOpen(true)}
                                    className="bg-indigo-600 text-white px-6 py-2 rounded-full font-bold hover:bg-indigo-700 transition-colors"
                                >
                                    Tạo bài viết ngay
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Create Post Modal */}
                {createModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
                        <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl animate-scale-up overflow-hidden flex flex-col max-h-[90vh]">
                            <div className="bg-gradient-to-r from-indigo-600 to-purple-700 px-6 py-4 flex justify-between items-center">
                                <h3 className="font-bold text-lg text-white flex items-center gap-2">
                                    <PlusCircle size={20} /> Tạo chủ đề mới
                                </h3>
                                <button onClick={() => setCreateModalOpen(false)} className="text-indigo-100 hover:text-white transition-colors bg-white/10 p-1 rounded-full"><X size={20} /></button>
                            </div>

                            <div className="p-6 overflow-y-auto custom-scrollbar">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">Chuyên mục <span className="text-red-500">*</span></label>
                                        <select
                                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none"
                                            value={selectedCategory}
                                            onChange={(e) => setSelectedCategory(e.target.value)}
                                        >
                                            {CATEGORIES.filter(c => c.id !== 'all').map(cat => (
                                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">Tiêu đề <span className="text-red-500">*</span></label>
                                        <input
                                            type="text"
                                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                            placeholder="Tiêu đề bài viết..."
                                            value={newPostTitle}
                                            onChange={(e) => setNewPostTitle(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Tag bổ sung (Tùy chọn)</label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                        placeholder="Ví dụ: hỏi đáp, review, tips..."
                                        value={newPostTags}
                                        onChange={(e) => setNewPostTags(e.target.value)}
                                    />
                                </div>

                                <div className="border border-gray-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500/50 transition-all">
                                    <div className="bg-gray-50 p-2 flex gap-1 border-b border-gray-200">
                                        <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600 transition-colors" title="Bold" onClick={() => setNewPostContent(prev => prev + '**Bold**')}><Bold size={18} /></button>
                                        <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600 transition-colors" title="Italic" onClick={() => setNewPostContent(prev => prev + '*Italic*')}><Italic size={18} /></button>
                                        <div className="w-px h-6 bg-gray-300 mx-1"></div>
                                        <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600 transition-colors" title="Heading" onClick={() => setNewPostContent(prev => prev + '\n# Heading\n')}><Type size={18} /></button>
                                        <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600 transition-colors" title="List" onClick={() => setNewPostContent(prev => prev + '\n- List item')}><List size={18} /></button>
                                        <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600 transition-colors" title="Link" onClick={() => setNewPostContent(prev => prev + '[Link Text](url)')}><LinkIcon size={18} /></button>
                                    </div>
                                    <textarea
                                        className="w-full h-64 p-4 bg-white border-0 resize-none focus:outline-none text-gray-800"
                                        placeholder="Chia sẻ câu chuyện của bạn..."
                                        value={newPostContent}
                                        onChange={(e) => setNewPostContent(e.target.value)}
                                    ></textarea>
                                </div>

                                {selectedFile && (
                                    <div className="mt-4 relative inline-block group animate-fade-in">
                                        <img src={URL.createObjectURL(selectedFile)} alt="Preview" className="h-32 w-auto rounded-xl border border-gray-200 shadow-md" />
                                        <button
                                            onClick={() => setSelectedFile(null)}
                                            className="absolute -top-2 -right-2 bg-white text-red-500 p-1.5 rounded-full shadow-lg hover:bg-red-50 transition-colors border border-gray-100"
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="bg-gray-50 px-6 py-4 flex justify-between items-center border-t border-gray-200">
                                <label className="flex items-center gap-2 text-gray-600 hover:text-indigo-600 cursor-pointer transition-colors px-4 py-2 hover:bg-indigo-50 rounded-xl border border-transparent hover:border-indigo-100">
                                    <ImageIcon size={20} />
                                    <span className="text-sm font-medium">Thêm ảnh</span>
                                    <input type="file" className="hidden" accept="image/*" onChange={(e) => e.target.files && setSelectedFile(e.target.files[0])} />
                                </label>
                                <button
                                    onClick={handleCreatePost}
                                    disabled={!newPostContent.trim() && !selectedFile}
                                    className="bg-indigo-600 text-white px-8 py-2.5 rounded-xl font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                                >
                                    Đăng bài
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Chat Window */}
            {activeChatFriend && (
                <div className="fixed bottom-0 right-4 z-50">
                    <ChatWindow
                        friendId={activeChatFriend.id}
                        friendName={activeChatFriend.name}
                        onClose={() => setActiveChatFriend(null)}
                    />
                </div>
            )}
        </div>
    );
};

export default ForumPage;