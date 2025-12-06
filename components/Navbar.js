'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, X, Fingerprint, LogIn, UserPlus, User, LogOut, Shield, ChevronDown, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSession, signOut } from 'next-auth/react';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { data: session, status } = useSession();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showUserMenu && !event.target.closest('.user-menu-container')) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showUserMenu]);

  const navItems = [
    { name: 'Features', href: '#features' },
    { name: 'How It Works', href: '#how-it-works' },
    { name: 'Pricing', href: '#pricing' },
    { name: 'Contact', href: '#contact' },
  ];

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-white/10 backdrop-blur-lg border-b border-white/20 shadow-lg'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <Link href="/">
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="flex items-center space-x-2 cursor-pointer"
          >
            <div className="relative">
              <Fingerprint className="w-8 h-8 text-cyan-400" strokeWidth={1.5} />
              <div className="absolute inset-0 blur-xl bg-cyan-400/30"></div>
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
              SmartAttend
            </span>
          </motion.div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {navItems.map((item, index) => (
              <motion.a
                key={item.name}
                href={item.href}
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="text-gray-200 hover:text-cyan-400 transition-colors duration-200 text-sm font-medium relative group"
              >
                {item.name}
                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-cyan-400 to-blue-500 group-hover:w-full transition-all duration-300"></span>
              </motion.a>
            ))}
          </div>

          {/* CTA Buttons / User Menu */}
          <div className="hidden md:flex items-center space-x-4">
            {status === 'authenticated' && session?.user ? (
              <div className="relative user-menu-container">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center space-x-3 px-4 py-2 bg-white/5 border border-white/10 rounded-full text-white hover:bg-white/10 transition-all"
                >
                  <div className="w-8 h-8 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-sm font-medium">{session.user.name}</span>
                  <ChevronDown className="w-4 h-4" />
                </motion.button>

                <AnimatePresence>
                  {showUserMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute right-0 mt-2 w-64 bg-gray-900 border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50"
                    >
                      {/* User Info */}
                      <div className="px-4 py-3 bg-white/5 border-b border-white/10">
                        <p className="text-white font-medium">{session.user.name}</p>
                        <p className="text-gray-400 text-sm">{session.user.email}</p>
                        {session.user.role && (
                          <div className="mt-2">
                            <span className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${
                              session.user.role === 'admin' 
                                ? 'bg-purple-500/10 text-purple-400 border border-purple-500/50'
                                : session.user.role === 'faculty'
                                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/50'
                                : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/50'
                            }`}>
                              <Shield className="w-3 h-3" />
                              <span>{session.user.role.charAt(0).toUpperCase() + session.user.role.slice(1)}</span>
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Menu Items */}
                      <div className="py-2">
                        {session.user.role === 'admin' && (
                          <Link href="/dashboard">
                            <button 
                              onClick={() => setShowUserMenu(false)}
                              className="w-full flex items-center space-x-3 px-4 py-2 text-gray-300 hover:bg-white/5 hover:text-white transition-colors"
                            >
                              <Shield className="w-4 h-4" />
                              <span className="text-sm">Admin Dashboard</span>
                            </button>
                          </Link>
                        )}
                        {session.user.role === 'student' && (
                          <Link href="/log-atd">
                            <button 
                              onClick={() => setShowUserMenu(false)}
                              className="w-full flex items-center space-x-3 px-4 py-2 text-gray-300 hover:bg-white/5 hover:text-white transition-colors"
                            >
                              <Clock className="w-4 h-4" />
                              <span className="text-sm">Log Attendance</span>
                            </button>
                          </Link>
                        )}
                        <Link href="/get-started">
                          <button 
                            onClick={() => setShowUserMenu(false)}
                            className="w-full flex items-center space-x-3 px-4 py-2 text-gray-300 hover:bg-white/5 hover:text-white transition-colors"
                          >
                            <User className="w-4 h-4" />
                            <span className="text-sm">My Profile</span>
                          </button>
                        </Link>
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            signOut({ callbackUrl: '/login' });
                          }}
                          className="w-full flex items-center space-x-3 px-4 py-2 text-red-400 hover:bg-red-500/10 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          <span className="text-sm">Sign Out</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <>
                <Link href="/login">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex items-center space-x-2 px-4 py-2 text-gray-200 hover:text-cyan-400 transition-colors duration-200"
                  >
                    <LogIn className="w-4 h-4" />
                    <span className="text-sm font-medium">Login</span>
                  </motion.button>
                </Link>
                <Link href="/get-started">
                  <motion.button
                    whileHover={{ scale: 1.05, boxShadow: '0 0 25px rgba(34, 211, 238, 0.5)' }}
                    whileTap={{ scale: 0.95 }}
                    className="flex items-center space-x-2 px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full text-white font-medium shadow-lg shadow-cyan-500/30"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span className="text-sm">Get Started</span>
                  </motion.button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden text-gray-200 hover:text-cyan-400 transition-colors"
          >
            {isMobileMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </motion.button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="md:hidden bg-black/95 backdrop-blur-lg border-t border-white/10"
          >
            <div className="px-4 py-6 space-y-4">
              {navItems.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  className="block text-gray-200 hover:text-cyan-400 transition-colors py-2 text-base font-medium"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.name}
                </a>
              ))}
              <div className="pt-4 space-y-3">
                {status === 'authenticated' && session?.user ? (
                  <>
                    <div className="px-4 py-3 bg-white/5 rounded-lg border border-white/10">
                      <p className="text-white font-medium">{session.user.name}</p>
                      <p className="text-gray-400 text-sm">{session.user.email}</p>
                      {session.user.role && (
                        <div className="mt-2">
                          <span className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${
                            session.user.role === 'admin' 
                              ? 'bg-purple-500/10 text-purple-400 border border-purple-500/50'
                              : session.user.role === 'faculty'
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/50'
                              : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/50'
                          }`}>
                            <Shield className="w-3 h-3" />
                            <span>{session.user.role.charAt(0).toUpperCase() + session.user.role.slice(1)}</span>
                          </span>
                        </div>
                      )}
                    </div>
                    {session.user.role === 'admin' && (
                      <Link href="/dashboard" className="w-full">
                        <button 
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-purple-500/10 border border-purple-500/50 text-purple-400 rounded-lg transition-colors"
                        >
                          <Shield className="w-4 h-4" />
                          <span>Admin Dashboard</span>
                        </button>
                      </Link>
                    )}
                    {session.user.role === 'student' && (
                      <Link href="/log-atd" className="w-full">
                        <button 
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-cyan-500/10 border border-cyan-500/50 text-cyan-400 rounded-lg transition-colors"
                        >
                          <Clock className="w-4 h-4" />
                          <span>Log Attendance</span>
                        </button>
                      </Link>
                    )}
                    <Link href="/get-started" className="w-full">
                      <button 
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="w-full flex items-center justify-center space-x-2 px-4 py-3 text-gray-200 hover:text-cyan-400 border border-gray-700 rounded-lg transition-colors"
                      >
                        <User className="w-4 h-4" />
                        <span>My Profile</span>
                      </button>
                    </Link>
                    <button
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        signOut({ callbackUrl: '/login' });
                      }}
                      className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-red-500/10 border border-red-500/50 text-red-400 rounded-lg transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link href="/login" className="w-full">
                      <button className="w-full flex items-center justify-center space-x-2 px-4 py-3 text-gray-200 hover:text-cyan-400 border border-gray-700 rounded-lg transition-colors">
                        <LogIn className="w-4 h-4" />
                        <span>Login</span>
                      </button>
                    </Link>
                    <Link href="/get-started" className="w-full">
                      <button className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg text-white font-medium shadow-lg">
                        <UserPlus className="w-4 h-4" />
                        <span>Get Started</span>
                      </button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
