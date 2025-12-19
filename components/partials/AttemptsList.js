import React, { useMemo } from 'react';
import { ScrollView, View, Text, Dimensions } from 'react-native';
import ProfileCircle from './ProfileCircle';
import { Colors} from '../../colors'
import getScoreColor from '../utils/GetScoreColor';

const { width, height } = Dimensions.get('window')

export default function AttemptList({
  attempts,
  filterUserIds = null,
  lastTry = null,
  iconsURL,
  iconUserWidth = 40
}) {

  const mergeAttempts = () => {
    const wordsMap = {};
    Object.entries(attempts).forEach(([userId, data]) => {
      const numericUserId = Number(userId);
      if (filterUserIds && !filterUserIds.includes(numericUserId)) return;
      data.attempts.forEach(a => {
        if (!wordsMap[a.word]) {
          wordsMap[a.word] = { word: a.word, score: a.score, user_attempts: [] };
        }
        wordsMap[a.word].user_attempts.push({ user: data.user, attempt: a });
      });
    });
    return Object.values(wordsMap).sort((a, b) => {
      const maxA = Math.max(...a.user_attempts.map(u => u.attempt.score));
      const maxB = Math.max(...b.user_attempts.map(u => u.attempt.score));
      return maxB - maxA;
    });
  };

  const displayedAttempts = useMemo(mergeAttempts, [attempts, filterUserIds]);

  return (
    <ScrollView showsVerticalScrollIndicator={false} style={styles.attemptsList}>
        {displayedAttempts.length>0 && (
            <View style={styles.attemptListWrapper}>
                {displayedAttempts.map((item, idx) => (
                <View
                    key={item.word}
                    style={[
                    styles.attemptItem,
                    idx !== displayedAttempts.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: '#ecf0f1'
                    }
                    ]}
                >

                    <View style={styles.usersRow}>
                    {item.user_attempts.map((u, index) => (
                        <View
                        key={`${item.word}-${u.user.id}`}
                        style={{
                            marginLeft: index === 0 ? 0 : -iconUserWidth * 0.75,
                            zIndex: item.user_attempts.length - index
                        }}
                        >
                        <ProfileCircle
                            sizeIcon={iconUserWidth}
                            user={u.user}
                            iconsURL={iconsURL}
                            showLevel={false}
                        />
                        </View>
                    ))}
                    </View>

                    <View style={styles.attemptWordContainer}>
                    <Text
                        style={[
                        styles.attemptWord,
                        item.word === lastTry?.word && { color: 'red' }
                        ]}
                    >
                        {item.word}
                    </Text>
                    </View>

                    <View
                    style={[
                        styles.scoreBadge,
                        { backgroundColor: getScoreColor(item.score) }
                    ]}
                    >
                    <Text style={styles.scoreText}>{item.score}%</Text>
                    </View>

                </View>
                ))}
            </View>
        )}
    </ScrollView>
  );
}

const styles = {
  attemptsList: {
    height: '100%'
  },
  attemptListWrapper: { backgroundColor: Colors.text, borderRadius: 20, padding: 5 },
  attemptItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 8 },
    usersRow: { flexDirection: 'row', width: width * 0.2 },
  attemptWordContainer: {
    flex: 1
  },
  attemptWord: { fontSize: 16, fontWeight: '600', color: Colors.textInverse, textTransform: 'capitalize' },
  scoreBadge: { paddingHorizontal: 8, paddingVertical: 8, borderRadius: 50, alignItems: 'center', minWidth: '20%'},
  scoreText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
};
