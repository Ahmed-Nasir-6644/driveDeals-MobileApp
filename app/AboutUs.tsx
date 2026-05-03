import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Linking,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function AboutUs() {
  const openLink = (url: string) => {
    Linking.openURL(url).catch(err => console.error('Failed to open URL:', err));
  };

  const teamMembers = [
    {
      name: 'Ahmed Nasir',
      role: 'Full Stack Developer',
      initials: 'AN',
      email: 'ahmednasir1212a@gmail.com',
      instagram: 'https://www.instagram.com/ahmednasir2003?igsh=MmZhZDQ1b3AwcDd6',
      linkedin: 'https://linkedin.com/',
      color: '#ff6b6b',
    },
    {
      name: 'Hamza',
      role: 'Full Stack Developer',
      initials: 'HB',
      email: 'hamzabukhari2004@gmail.com',
      instagram: 'https://www.instagram.com/hamzabukhari?igsh=MXB6ZGt2N2hieHhmaQ==',
      linkedin: 'https://linkedin.com/',
      color: '#4facfe',
    },

  ];

  const services = [
    {
      icon: 'search',
      title: 'Browse Listings',
      desc: 'Explore thousands of verified car listings with detailed specifications.',
    },
    {
      icon: 'phone-portrait',
      title: 'Easy Posting',
      desc: 'Post your car for sale in minutes with detailed specs and images.',
    },
    {
      icon: 'bulb',
      title: 'AI Recommendations',
      desc: 'Get AI-powered car recommendations based on your preferences.',
    },
    {
      icon: 'chatbubbles',
      title: 'Secure Messaging',
      desc: 'Direct messaging with encrypted, secure communication.',
    },
    {
      icon: 'analytics',
      title: 'Track Progress',
      desc: 'Monitor your ads, bids, and messages with real-time updates.',
    },
    {
      icon: 'checkmark-circle',
      title: 'Verified Sellers',
      desc: 'All sellers are verified for safe and trustworthy transactions.',
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0a0f" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>About Drive Deals</Text>
          <Text style={styles.subtitle}>Your trusted platform for buying and selling cars in Pakistan</Text>
        </View>

        {/* Mission Section */}
        <View style={styles.missionSection}>
          <MissionCard
            icon="target"
            title="Our Mission"
            desc="To revolutionize the used car market in Pakistan by providing a transparent, secure, and user-friendly platform where buyers and sellers can connect and transact with confidence."
          />
          <MissionCard
            icon="rocket"
            title="Our Vision"
            desc="To become the leading automotive marketplace in Pakistan, connecting millions of buyers and sellers through innovation, trust, and exceptional customer service."
          />
          <MissionCard
            icon="bulb"
            title="Our Values"
            desc="We believe in transparency, security, and customer-first approach. Every interaction is designed to build trust and deliver unparalleled value to our community."
          />
        </View>

        {/* Stats Section */}
        <View style={styles.statsSection}>
          <Text style={styles.statsTitle}>By The Numbers</Text>
          <View style={styles.statsGrid}>
            <StatCard number="5000+" label="Cars Listed" />
            <StatCard number="10K+" label="Happy Users" />
            <StatCard number="24/7" label="Support Available" />
            <StatCard number="100%" label="Secure Transactions" />
          </View>
        </View>

        {/* Services Section */}
        <View style={styles.servicesSection}>
          <Text style={styles.servicesTitle}>Why Choose Drive Deals?</Text>
          <View style={styles.servicesList}>
            {services.map((service, idx) => (
              <ServiceCard
                key={idx}
                icon={service.icon}
                title={service.title}
                desc={service.desc}
              />
            ))}
          </View>
        </View>

        {/* Location Section */}
        <View style={styles.locationSection}>
          <Text style={styles.locationTitle}>Visit Us</Text>
          <Text style={styles.locationDesc}>
            Our head office is located at FAST NUCES Lahore. Feel free to visit us or reach out anytime.
          </Text>
          <View style={styles.locationCard}>
            <Ionicons name="location" size={32} color="#d4ff3a" />
            <Text style={styles.locationText}>FAST NUCES Lahore</Text>
            <Text style={styles.locationSubtext}>Lahore, Pakistan</Text>
            <TouchableOpacity
              style={styles.locationButton}
              onPress={() => openLink('https://maps.google.com/?q=FAST+NUCES+Lahore')}
            >
              <Text style={styles.locationButtonText}>View on Map</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Team Section */}
        <View style={styles.teamSection}>
          <Text style={styles.teamTitle}>Meet Our Developers</Text>
          <Text style={styles.teamDesc}>
            Talented developers passionate about creating the best car marketplace experience.
          </Text>
          <View style={styles.teamGrid}>
            {teamMembers.map((member, idx) => (
              <TeamMember key={idx} member={member} />
            ))}
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// Mission Card Component
function MissionCard({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <View style={styles.missionCard}>
      <View style={styles.missionIcon}>
        <Ionicons name={icon as any} size={32} color="#d4ff3a" />
      </View>
      <Text style={styles.missionTitle}>{title}</Text>
      <Text style={styles.missionDesc}>{desc}</Text>
    </View>
  );
}

// Stat Card Component
function StatCard({ number, label }: { number: string; label: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statNumber}>{number}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// Service Card Component
function ServiceCard({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <View style={styles.serviceCard}>
      <View style={styles.serviceIcon}>
        <Ionicons name={icon as any} size={28} color="#d4ff3a" />
      </View>
      <Text style={styles.serviceTitle}>{title}</Text>
      <Text style={styles.serviceDesc}>{desc}</Text>
    </View>
  );
}

// Team Member Component
function TeamMember({ member }: { member: any }) {
  const openEmail = (email: string) => {
    Linking.openURL(`mailto:${email}`);
  };

  return (
    <View style={styles.teamCard}>
      <View style={[styles.avatar, { backgroundColor: member.color }]}>
        <Text style={styles.avatarText}>{member.initials}</Text>
      </View>
      <Text style={styles.memberName}>{member.name}</Text>
      <Text style={styles.memberRole}>{member.role}</Text>
      <View style={styles.socialLinks}>
        <TouchableOpacity onPress={() => openEmail(member.email)}>
          <Ionicons name="mail" size={20} color="#d4ff3a" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => Linking.openURL(member.instagram)}>
          <Ionicons name="logo-instagram" size={20} color="#d4ff3a" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => Linking.openURL(member.linkedin)}>
          <Ionicons name="logo-linkedin" size={20} color="#d4ff3a" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  header: {
    paddingVertical: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    fontWeight: '400',
  },
  missionSection: {
    paddingHorizontal: 16,
    paddingVertical: 32,
    gap: 16,
  },
  missionCard: {
    backgroundColor: '#16171f',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  missionIcon: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: 'rgba(212,255,58,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  missionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
  },
  missionDesc: {
    fontSize: 14,
    color: '#aaa',
    textAlign: 'center',
    lineHeight: 20,
  },
  statsSection: {
    backgroundColor: '#16171f',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#222',
    paddingVertical: 32,
    paddingHorizontal: 16,
    marginVertical: 24,
  },
  statsTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#0a0a0f',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '900',
    color: '#d4ff3a',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  servicesSection: {
    paddingHorizontal: 16,
    paddingVertical: 32,
  },
  servicesTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 24,
  },
  servicesList: {
    gap: 16,
  },
  serviceCard: {
    backgroundColor: '#16171f',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  serviceIcon: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: 'rgba(212,255,58,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  serviceTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
  },
  serviceDesc: {
    fontSize: 13,
    color: '#aaa',
    textAlign: 'center',
    lineHeight: 18,
  },
  locationSection: {
    paddingHorizontal: 16,
    paddingVertical: 32,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#222',
    marginVertical: 24,
  },
  locationTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 12,
  },
  locationDesc: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  locationCard: {
    backgroundColor: '#16171f',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  locationText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
    marginTop: 12,
  },
  locationSubtext: {
    fontSize: 13,
    color: '#888',
    marginTop: 4,
    marginBottom: 16,
  },
  locationButton: {
    backgroundColor: '#d4ff3a',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 20,
  },
  locationButtonText: {
    color: '#0a0a0f',
    fontWeight: '800',
    fontSize: 14,
  },
  teamSection: {
    paddingHorizontal: 16,
    paddingVertical: 32,
  },
  teamTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  teamDesc: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  teamGrid: {
    gap: 16,
  },
  teamCard: {
    backgroundColor: '#16171f',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0a0a0f',
  },
  memberName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  memberRole: {
    fontSize: 12,
    fontWeight: '700',
    color: '#d4ff3a',
    textTransform: 'uppercase',
    marginBottom: 16,
    letterSpacing: 1,
  },
  socialLinks: {
    flexDirection: 'row',
    gap: 16,
  },
});
