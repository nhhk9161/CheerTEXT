import { db, auth } from './firebase.config';
import { ref, set } from 'firebase/database';
import { signInAnonymously } from 'firebase/auth';

async function test() {
  try {
    // 익명 로그인 테스트
    const userCredential = await signInAnonymously(auth);
    console.log('✅ 로그인 성공:', userCredential.user.uid);

    // DB 쓰기 테스트
    await set(ref(db, 'test/connection'), {
      message: '연결 성공!',
      timestamp: Date.now()
    });
    console.log('✅ DB 쓰기 성공');

  } catch (error) {
    console.error('❌ 오류:', error);
  }
}

test();
