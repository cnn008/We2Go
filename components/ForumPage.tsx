import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { supabase } from '../lib/supabaseClient';
import { socialService, ForumPost, ForumComment } from '../services/socialService';
import { MessageSquare, Heart, Share2, MoreHorizontal, Image as ImageIcon, Send, UserPlus, MessageCircle, X, Check, PlusCircle, Bold, Italic, Link as LinkIcon, List, Type } from 'lucide-react';
import ChatWindow from './ChatWindow';

interface ForumPageProps {
    onBack: () => void;
}

const ForumPage: React.FC<ForumPageProps> = ({ onBack }) => {
    const [posts, setPosts] = useState<ForumPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [newPostTitle, setNewPostTitle] = useState("");
    const [newPostContent, setNewPostContent] = useState("");
    const [newPostTags, setNewPostTags] = useState("");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [user, setUser] = useState<any>(null);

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
            const tagsList = newPostTags.split(',').map(t => t.trim()).filter(t => t);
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

    return (
        <div className="min-h-screen bg-gray-100 pt-24 pb-10 px-4">
            <div className="max-w-2xl mx-auto">
                {/* Header with Prominent Create Button */}
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Diễn đàn cộng đồng</h1>
                        <p className="text-gray-500 text-sm">Chia sẻ kinh nghiệm, kết nối bạn bè</p>
                    </div>
                    <button
                        onClick={() => setCreateModalOpen(true)}
                        className="bg-brand-600 text-white px-5 py-2.5 rounded-full font-bold shadow-lg hover:bg-brand-700 transition-all flex items-center gap-2 transform hover:scale-105 active:scale-95"
                    >
                        <PlusCircle size={20} /> Tạo chủ đề mới
                    </button>
                </div>

                {/* Create Post Modal */}
                {createModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
                        <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl animate-scale-up overflow-hidden flex flex-col max-h-[90vh]">
                            {/* Modal Header */}
                            <div className="bg-slate-900 px-6 py-4 flex justify-between items-center">
                                <h3 className="font-bold text-lg text-white">Tạo chủ đề mới</h3>
                                <button onClick={() => setCreateModalOpen(false)} className="text-gray-400 hover:text-white transition-colors"><X size={24} /></button>
                            </div>

                            <div className="p-6 overflow-y-auto custom-scrollbar">
                                {/* Title Input */}
                                <div className="mb-4">
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Tiêu đề</label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all"
                                        placeholder="Nhập tiêu đề bài viết..."
                                        value={newPostTitle}
                                        onChange={(e) => setNewPostTitle(e.target.value)}
                                    />
                                </div>

                                {/* Tags Input */}
                                <div className="mb-4">
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Tag chủ đề</label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all"
                                        placeholder="Mỗi tag cách nhau bởi dấu phẩy (ví dụ: du lịch, kinh nghiệm, hỏi đáp)"
                                        value={newPostTags}
                                        onChange={(e) => setNewPostTags(e.target.value)}
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Tối đa 10 Tag</p>
                                </div>

                                {/* Editor Toolbar */}
                                <div className="border border-gray-300 rounded-t-lg bg-gray-50 p-2 flex gap-1 flex-wrap border-b-0">
                                    <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600" title="Bold" onClick={() => setNewPostContent(prev => prev + '**Bold**')}><Bold size={18} /></button>
                                    <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600" title="Italic" onClick={() => setNewPostContent(prev => prev + '*Italic*')}><Italic size={18} /></button>
                                    <div className="w-px h-6 bg-gray-300 mx-1"></div>
                                    <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600" title="Heading" onClick={() => setNewPostContent(prev => prev + '\n# Heading\n')}><Type size={18} /></button>
                                    <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600" title="List" onClick={() => setNewPostContent(prev => prev + '\n- List item')}><List size={18} /></button>
                                    <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600" title="Link" onClick={() => setNewPostContent(prev => prev + '[Link Text](url)')}><LinkIcon size={18} /></button>
                                </div>

                                {/* Editor Area */}
                                <textarea
                                    className="w-full h-64 p-4 bg-white border border-gray-300 rounded-b-lg border-t-0 focus:outline-none focus:ring-2 focus:ring-brand-500/20 resize-none text-gray-800 font-mono text-sm leading-relaxed"
                                    placeholder="Nội dung bài viết..."
                                    value={newPostContent}
                                    onChange={(e) => setNewPostContent(e.target.value)}
                                ></textarea>

                                {selectedFile && (
                                    <div className="mt-4 relative inline-block group animate-fade-in">
                                        <img src={URL.createObjectURL(selectedFile)} alt="Preview" className="h-32 w-auto rounded-lg border border-gray-200 shadow-md" />
                                        <button
                                            onClick={() => setSelectedFile(null)}
                                            className="absolute -top-2 -right-2 bg-white text-red-500 p-1.5 rounded-full shadow-lg hover:bg-red-50 transition-colors border border-gray-100"
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Footer Actions */}
                            <div className="bg-gray-50 px-6 py-4 flex justify-between items-center border-t border-gray-200">
                                <label className="flex items-center gap-2 text-gray-600 hover:text-brand-600 cursor-pointer transition-colors px-3 py-2 hover:bg-brand-50 rounded-lg border border-transparent hover:border-brand-100">
                                    <ImageIcon size={20} />
                                    <span className="text-sm font-medium">Thêm ảnh</span>
                                    <input type="file" className="hidden" accept="image/*" onChange={(e) => e.target.files && setSelectedFile(e.target.files[0])} />
                                </label>
                                <button
                                    onClick={handleCreatePost}
                                    disabled={!newPostContent.trim() && !selectedFile}
                                    className="bg-brand-600 text-white px-8 py-2.5 rounded-lg font-bold hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                                >
                                    Đăng bài
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Posts Feed */}
                <div className="space-y-6">
                    {loading ? (
                        [1, 2, 3].map(i => (
                            <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 animate-pulse">
                                <div className="flex gap-4 mb-4">
                                    <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                                    <div className="flex-1 space-y-2">
                                        <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                                        <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                                    </div>
                                </div>
                                <div className="h-24 bg-gray-200 rounded-xl mb-4"></div>
                            </div>
                        ))
                    ) : posts.length > 0 ? (
                        posts.map(post => (
                            <div key={post.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow overflow-hidden">
                                <div className="p-6">
                                    {/* Post Header */}
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex gap-3 group relative cursor-pointer">
                                            <img
                                                src={post.user?.avatar_url || `https://ui-avatars.com/api/?name=${post.user?.name}&background=random`}
                                                alt={post.user?.name}
                                                className="w-10 h-10 rounded-full object-cover border border-gray-100"
                                            />
                                            <div>
                                                <h4 className="font-bold text-gray-900 leading-tight hover:underline">{post.user?.name}</h4>
                                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                                    <span className="bg-gradient-to-r from-yellow-100 to-yellow-200 text-yellow-800 px-1.5 py-0.5 rounded font-bold border border-yellow-300">LV.{post.user?.level}</span>
                                                    <span>•</span>
                                                    <span>{new Date(post.created_at).toLocaleDateString('vi-VN')}</span>
                                                </div>
                                            </div>

                                            {/* User Quick Actions Tooltip */}
                                            <div className="absolute top-10 left-0 bg-white shadow-xl rounded-xl p-2 w-48 z-10 hidden group-hover:block border border-gray-100 animate-fade-in">
                                                <div className="flex flex-col gap-1">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handleFriendAction(post.user_id, 'add'); }}
                                                        className="flex items-center gap-3 text-sm text-gray-700 hover:text-brand-600 hover:bg-brand-50 p-2 rounded-lg transition-colors text-left font-medium"
                                                    >
                                                        <UserPlus size={16} /> Kết bạn
                                                    </button>
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handleFriendAction(post.user_id, 'chat'); }}
                                                        className="flex items-center gap-3 text-sm text-gray-700 hover:text-brand-600 hover:bg-brand-50 p-2 rounded-lg transition-colors text-left font-medium"
                                                    >
                                                        Nhắn tin
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                        <button className="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-100 rounded-full"><MoreHorizontal size={20} /></button>
                                    </div>

                                    {/* Post Content */}
                                    <div className="mb-4">
                                        {post.title && <h3 className="text-xl font-bold text-gray-900 mb-2">{post.title}</h3>}

                                        {post.tags && post.tags.length > 0 && (
                                            <div className="flex flex-wrap gap-2 mb-3">
                                                {post.tags.map((tag, idx) => (
                                                    <span key={idx} className="bg-brand-50 text-brand-700 text-xs px-2.5 py-1 rounded-full font-medium border border-brand-100">
                                                        #{tag}
                                                    </span>
                                                ))}
                                            </div>
                                        )}

                                        <div className="text-gray-800 text-[15px] prose prose-slate max-w-none">
                                            <ReactMarkdown>{post.content}</ReactMarkdown>
                                        </div>

                                        {post.image_url && (
                                            <img src={post.image_url} alt="Post content" className="mt-3 rounded-xl w-full h-auto max-h-[500px] object-cover border border-gray-100 shadow-sm" />
                                        )}
                                    </div>

                                    {/* Post Actions */}
                                    <div className="flex items-center gap-6 pt-4 border-t border-gray-50">
                                        <button
                                            onClick={() => handleLike(post)}
                                            className={`flex items-center gap-2 text-sm font-medium transition-colors ${post.is_liked_by_me ? 'text-red-500' : 'text-gray-500 hover:text-red-500'
                                                }`}
                                        >
                                            <Heart size={20} className={post.is_liked_by_me ? 'fill-current' : ''} />
                                            {post.likes_count > 0 ? post.likes_count : 'Thích'}
                                        </button>
                                        <button
                                            onClick={() => toggleComments(post.id)}
                                            className={`flex items-center gap-2 text-sm font-medium transition-colors ${expandedPostId === post.id ? 'text-brand-600' : 'text-gray-500 hover:text-brand-600'
                                                }`}
                                        >
                                            <MessageSquare size={20} />
                                            {post.comments_count > 0 ? `${post.comments_count} Bình luận` : 'Bình luận'}
                                        </button>
                                        <button className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-brand-600 transition-colors ml-auto">
                                            <Share2 size={20} />
                                            Chia sẻ
                                        </button>
                                    </div>
                                </div>

                                {/* Comments Section */}
                                {expandedPostId === post.id && (
                                    <div className="bg-gray-50 border-t border-gray-100 p-4 animate-fade-in">
                                        {/* Comment Input */}
                                        <div className="flex gap-3 mb-4">
                                            <img
                                                src={user?.user_metadata?.avatar_url || "https://via.placeholder.com/32"}
                                                alt="My Avatar"
                                                className="w-8 h-8 rounded-full border border-gray-200"
                                            />
                                            <div className="flex-1 relative">
                                                <input
                                                    type="text"
                                                    placeholder="Viết bình luận..."
                                                    className="w-full pl-4 pr-10 py-2 bg-white rounded-full border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-sm"
                                                    value={commentInput}
                                                    onChange={(e) => setCommentInput(e.target.value)}
                                                    onKeyDown={(e) => e.key === 'Enter' && handleSendComment(post.id)}
                                                />
                                                <button
                                                    onClick={() => handleSendComment(post.id)}
                                                    disabled={!commentInput.trim()}
                                                    className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 text-brand-600 hover:bg-brand-50 rounded-full disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                                >
                                                    <Send size={16} />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Comments List */}
                                        <div className="space-y-4 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
                                            {loadingComments && !comments[post.id] ? (
                                                <div className="flex justify-center py-4"><div className="w-5 h-5 border-2 border-brand-600 border-t-transparent rounded-full animate-spin"></div></div>
                                            ) : comments[post.id]?.length > 0 ? (
                                                comments[post.id].map(comment => (
                                                    <div key={comment.id} className="flex gap-3">
                                                        <div className="group relative cursor-pointer">
                                                            <img
                                                                src={comment.user?.avatar_url || `https://ui-avatars.com/api/?name=${comment.user?.name}&background=random`}
                                                                alt={comment.user?.name}
                                                                className="w-8 h-8 rounded-full border border-gray-200 flex-shrink-0"
                                                            />
                                                            {/* Commenter Quick Actions Tooltip */}
                                                            <div className="absolute top-8 left-0 bg-white shadow-xl rounded-xl p-2 w-48 z-10 hidden group-hover:block border border-gray-100 animate-fade-in">
                                                                <div className="flex flex-col gap-1">
                                                                    <button
                                                                        onClick={(e) => { e.stopPropagation(); handleFriendAction(comment.user_id, 'add'); }}
                                                                        className="flex items-center gap-3 text-sm text-gray-700 hover:text-brand-600 hover:bg-brand-50 p-2 rounded-lg transition-colors text-left font-medium"
                                                                    >
                                                                        <UserPlus size={16} /> Kết bạn
                                                                    </button>
                                                                    <button
                                                                        onClick={(e) => { e.stopPropagation(); handleFriendAction(comment.user_id, 'chat'); }}
                                                                        className="flex items-center gap-3 text-sm text-gray-700 hover:text-brand-600 hover:bg-brand-50 p-2 rounded-lg transition-colors text-left font-medium"
                                                                    >
                                                                        <MessageCircle size={16} /> Nhắn tin
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex-1">
                                                            <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-gray-100 shadow-sm inline-block">
                                                                <h5 className="font-bold text-xs text-gray-900 mb-0.5">{comment.user?.name}</h5>
                                                                <p className="text-sm text-gray-800">{comment.content}</p>
                                                            </div>
                                                            <div className="text-[10px] text-gray-400 mt-1 ml-2">
                                                                {new Date(comment.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} • {new Date(comment.created_at).toLocaleDateString('vi-VN')}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <p className="text-center text-gray-400 text-sm py-2">Chưa có bình luận nào. Hãy là người đầu tiên!</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-16 bg-white rounded-3xl border-2 border-dashed border-gray-200">
                            <div className="bg-brand-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                                <MessageSquare className="text-brand-500" size={40} />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Chưa có chủ đề nào</h3>
                            <p className="text-gray-500 mb-8 max-w-xs mx-auto">Cộng đồng đang chờ đợi câu chuyện thú vị từ bạn. Hãy bắt đầu ngay!</p>
                            <button
                                onClick={() => setCreateModalOpen(true)}
                                className="bg-brand-600 text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:bg-brand-700 hover:shadow-xl transition-all transform hover:-translate-y-1"
                            >
                                Tạo chủ đề đầu tiên
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Chat Window Overlay */}
            {activeChatFriend && (
                <ChatWindow
                    friendId={activeChatFriend.id}
                    friendName={activeChatFriend.name}
                    friendAvatar={activeChatFriend.avatar}
                    onClose={() => setActiveChatFriend(null)}
                />
            )}
        </div>
    );
};

export default ForumPage;
